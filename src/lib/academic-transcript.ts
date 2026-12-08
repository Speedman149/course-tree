import type {TranscriptChoice} from './transcript';
import {resolveCourseId,type CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
import {newId,decodeAcademic,exemption,semesterPeriod,type AcademicState,type AcademicStatus,type AcademicEntry,type Season,type Semester} from './academic';
/** Local additive import. Source terms describe provenance, never an automatic exemption placement. */
export function importAcademicTranscript(state:AcademicState,choices:TranscriptChoice[],selected:ReadonlySet<string>,index:CourseIndex){
 const semesters=[...state.semesters],entries=[...state.entries],canonical=(id:string)=>resolveCourseId(id,index)??id;
 const fingerprints=new Map(entries.map((e,i)=>[JSON.stringify([canonical(e.courseId),e.status,e.location,e.credits]),i])),exemptions=new Map<string,number[]>();
 entries.forEach((e,i)=>{if(exemption(e)){const id=canonical(e.courseId),group=exemptions.get(id)??[];group.push(i);exemptions.set(id,group);}});
 let added=0,updated=0,conflicts=0,provenanceUpdates=0;
 for(const choice of choices){if(!selected.has(choice.key))continue;for(const row of choice.records){
  const courseId=canonical(row.sourceId);if(!/^\d{6,8}$/.test(courseId))continue;
  const match=/^(\d{4})-\d{4} (winter|spring|summer)$/.exec(row.semester),sourceSemester=match&&Number(match[1])>=1950&&Number(match[1])<=2200?{year:Number(match[1]),season:match[2] as Season}:undefined;
  const status:AcademicStatus=({passed:'completed',exemption:'exempt-credit','zero-exemption':'exempt-zero',failed:'failed',review:'review'} as const)[row.completion],isExemption=status==='exempt-credit'||status==='exempt-zero';
  const credits=status==='exempt-zero'?0:row.credits??undefined,grade=typeof row.numericGrade==='number'&&row.numericGrade>=0&&row.numericGrade<=100?row.numericGrade:undefined;
  let location=isExemption?'exemptions':'unassigned';
  if(!isExemption&&sourceSemester){let term=semesters.find(s=>s.year===sourceSemester.year&&s.season===sourceSemester.season&&s.active!==false);if(!term){term={id:newId(),...sourceSemester};semesters.push(term);}location=term.id;}
  const key=JSON.stringify([courseId,status,location,credits]);let at=fingerprints.get(key);
  if(isExemption){const candidates=exemptions.get(courseId)??[],origin=(e:AcademicEntry)=>e.sourceSemester??semesters.find(s=>s.id===e.location),sameTerm=(s:Pick<Semester,'year'|'season'>|undefined)=>!!s&&!!sourceSemester&&semesterPeriod({...s,id:'source'})===semesterPeriod({...sourceSemester,id:'source'});
   at=candidates.find(i=>sameTerm(origin(entries[i])));
   if(at===undefined)at=candidates.find(i=>!entries[i].sourceSemester&&entries[i].status===status&&(entries[i].credits??index.get(courseId)?.credits)===credits);
   if(at===undefined&&!repeatRule(index.get(courseId)))at=candidates[0];
  }
  if(at!==undefined){const previous=entries[at],different=previous.status!==status||previous.credits!==undefined&&credits!==undefined&&previous.credits!==credits||previous.grade!==undefined&&grade!==undefined&&previous.grade!==grade;
   if(different)conflicts++;if(isExemption&&!previous.sourceSemester&&sourceSemester)provenanceUpdates++;const next={...previous,...(previous.grade===undefined&&grade!==undefined?{grade}:{}),...(isExemption&&!previous.sourceSemester&&sourceSemester?{sourceSemester}:{})};if(previous.grade!==next.grade)updated++;entries[at]=next;continue;
  }
  const entry:AcademicEntry={id:newId(),courseId,status,location,credits,quantity:1,...(grade!==undefined?{grade}:{}),...(isExemption&&sourceSemester?{sourceSemester}:{})};fingerprints.set(key,entries.length);if(isExemption){const group=exemptions.get(courseId)??[];group.push(entries.length);exemptions.set(courseId,group);}entries.push(entry);added++;
 }}
 return {state:!added&&!updated&&!provenanceUpdates&&state.version===2?state:decodeAcademic(JSON.stringify({...state,semesters,entries})),added,updated,conflicts};
}
