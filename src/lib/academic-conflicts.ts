import {decodeAcademic,entryCourse,pinAcademicAttempts,exemption,type Semester,type AcademicEntry,type AcademicState} from './academic';
import type {CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
export interface PlacementConflict {key:string;courseId:string;location:string;rows:AcademicEntry[];existingIds:string[];incomingIds:string[]}
const identity=(e:AcademicEntry,index:CourseIndex)=>entryCourse(e,index)?.id??e.courseId;
/** Deliberately excludes record ID and placement, but retains every academic field.
 * Matching grades alone do not prove that two academic attempts are identical. */
type AttemptTerms=ReadonlyMap<string,Pick<Semester,'year'|'season'>>;
const meaning=(e:AcademicEntry,index:CourseIndex,terms:AttemptTerms)=>JSON.stringify([identity(e,index),e.status,e.grade,e.credits,e.quantity,e.groupId,e.waivesPrerequisites,e.sourceSemester,e.attemptSemester??e.sourceSemester??(!exemption(e)?terms.get(e.location):undefined),e.archived===true]);
const groupKey=(e:AcademicEntry,index:CourseIndex)=>JSON.stringify([e.location,identity(e,index)]);
export function placementConflicts(state:AcademicState,index:CourseIndex):PlacementConflict[]{
 const terms=new Set(state.semesters.map(s=>s.id)),groups=new Map<string,AcademicEntry[]>();
 for(const e of state.entries){if(e.archived||(!terms.has(e.location)&&e.location!=='wishlist'&&!(e.location==='unassigned'&&e.status==='planned'&&e.grade===undefined&&!e.attemptSemester&&!e.sourceSemester))||repeatRule(entryCourse(e,index)))continue;const key=groupKey(e,index),rows=groups.get(key)??[];rows.push(e);groups.set(key,rows);}
 return [...groups].filter(([,rows])=>rows.length>1).map(([key,rows])=>({key,courseId:identity(rows[0],index),location:rows[0].location,rows,existingIds:rows.map(e=>e.id),incomingIds:[]}));
}
const groupSignature=(rows:readonly AcademicEntry[],index:CourseIndex,terms:AttemptTerms)=>rows.map(e=>e.id+':'+meaning(e,index,terms)).sort().join('|');
export function prepareAcademicMutation(previous:AcademicState,candidate:AcademicState,index:CourseIndex,reviewExisting=false,intent:'add'|'move'|'restore'='add'){
 let next=pinAcademicAttempts(previous,candidate);const oldById=new Map(previous.entries.map(e=>[e.id,e])),oldGroups=new Map(placementConflicts(previous,index).map(c=>[c.key,c]));
 const oldTerms:AttemptTerms=new Map(previous.semesters.map(s=>[s.id,{year:s.year,season:s.season}])),nextTerms:AttemptTerms=new Map(next.semesters.map(s=>[s.id,{year:s.year,season:s.season}]));
 const duplicates=placementConflicts(next,index),removals=new Set<string>(),restores=new Map<string,AcademicEntry>(),archives=new Map<string,AcademicEntry>(),conflicts:PlacementConflict[]=[];
 for(const group of duplicates){
  const old=oldGroups.get(group.key);
  if(group.location!=='wishlist'&&!reviewExisting&&old&&groupSignature(old.rows,index,oldTerms)===groupSignature(group.rows,index,nextTerms))continue;
  const unchanged=(e:AcademicEntry)=>{const before=oldById.get(e.id);return !!before&&!before.archived&&before.location===e.location&&meaning(before,index,oldTerms)===meaning(e,index,nextTerms);};
  const ranked=[...group.rows.filter(unchanged),...group.rows.filter(e=>!unchanged(e))],unique:AcademicEntry[]=[];
  for(const e of ranked){const wish=group.location==='wishlist'||group.location==='unassigned',plain=(row:AcademicEntry)=>row.status==='planned'&&row.grade===undefined;
   const equivalent=unique.find(other=>meaning(other,index,wish?new Map():nextTerms)===meaning(e,index,wish?new Map():nextTerms));
   if(wish&&equivalent&&plain(e)&&plain(equivalent)){
    const before=oldById.get(e.id);
    // Consolidation is reversible; an intentional move also clears its source placement.
    if(before||intent==='restore')archives.set(e.id,{...(before??e),archived:true});else removals.add(e.id);
    continue;
   }
   // Never consolidate existing history automatically, even if grades happen to match.
   if(!wish&&equivalent&&!reviewExisting&&!old){const before=oldById.get(e.id);if(before&&before.location!==e.location)restores.set(e.id,before);else removals.add(e.id);}
   else unique.push(e);
  }
  if(unique.length>1&&(reviewExisting||!old||groupSignature(old.rows,index,oldTerms)!==groupSignature(group.rows,index,nextTerms)))conflicts.push({...group,rows:unique,existingIds:unique.filter(unchanged).map(e=>e.id),incomingIds:unique.filter(e=>!unchanged(e)).map(e=>e.id)});
 }
 if(removals.size||restores.size||archives.size)next={...next,entries:next.entries.filter(e=>!removals.has(e.id)).map(e=>archives.get(e.id)??restores.get(e.id)??e)};
 const same=JSON.stringify({...next,version:previous.version})===JSON.stringify(previous);return {state:same?previous:next,conflicts,redundant:removals.size+restores.size+archives.size};
}
/** Keep a selected placement. Displaced academic information remains in private,
 * recoverable history; it is excluded from calculations until explicitly restored. */
export function resolvePlacementConflicts(previous:AcademicState,candidate:AcademicState,index:CourseIndex,conflicts:readonly PlacementConflict[],choices:ReadonlyMap<string,string>):AcademicState {
 const originals=new Map(previous.entries.map(e=>[e.id,e])),changes=new Map<string,AcademicEntry>();
 for(const group of conflicts){const chosen=choices.get(group.key),winner=group.rows.find(e=>e.id===chosen);if(!winner)throw Error('בחרו רשומה אחת לכל התנגשות');
  const keepExisting=group.existingIds.includes(winner.id);
  for(const e of group.rows){if(e.id===winner.id)continue;const original=originals.get(e.id);
   if(keepExisting&&original&&original.location!==group.location&&!original.archived)changes.set(e.id,original);
   else changes.set(e.id,{...e,archived:true});
  }
 }
 const result=decodeAcademic(JSON.stringify({...candidate,entries:candidate.entries.map(e=>changes.get(e.id)??e)}));
 // A restored source can itself conflict after a bulk operation. Require another
 // coherent review rather than bypassing the invariant.
 return result;
}