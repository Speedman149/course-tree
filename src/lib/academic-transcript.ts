import type {TranscriptChoice} from './transcript';
import {resolveCourseId,type CourseIndex} from './graph';
import {newId,decodeAcademic,type AcademicState,type AcademicStatus,type Season} from './academic';
/** Reuses the local transcript parser; keeps optional numeric grades locally; strips names and identifying text.
 * Additive and idempotent. Never overwrites manually recorded history. */
export function importAcademicTranscript(state:AcademicState,choices:TranscriptChoice[],selected:ReadonlySet<string>,index:CourseIndex){
 const semesters=[...state.semesters],entries=[...state.entries],fingerprints=new Set(entries.map(e=>JSON.stringify([e.courseId,e.status,e.location,e.credits])));let added=0,updated=0;
 for(const choice of choices){if(!selected.has(choice.key))continue;
  for(const row of choice.records){
   const courseId=resolveCourseId(row.sourceId,index)??row.sourceId;if(!/^\d{6,8}$/.test(courseId))continue;
   const match=row.semester.match(/^(\d{4})-\d{4} (winter|spring|summer)$/);let location='unassigned';
   if(match){const year=Number(match[1]),season=match[2] as Season;if(year>=1950&&year<=2200){let semester=semesters.find(s=>s.year===year&&s.season===season&&s.active!==false);if(!semester){semester={id:newId(),year,season};semesters.push(semester);}location=semester.id;}}
   const status:AcademicStatus=({passed:'completed',exemption:'exempt-credit','zero-exemption':'exempt-zero',failed:'failed',review:'review'} as const)[row.completion];
   const credits=row.completion==='zero-exemption'?0:row.credits??undefined,key=JSON.stringify([courseId,status,location,credits]);
   const grade=typeof row.numericGrade==='number'&&row.numericGrade>=0&&row.numericGrade<=100?row.numericGrade:undefined;
   if(fingerprints.has(key)){const at=entries.findIndex(e=>JSON.stringify([e.courseId,e.status,e.location,e.credits])===key);if(at>=0&&entries[at].grade===undefined&&grade!==undefined){entries[at]={...entries[at],grade};updated++;}continue;}fingerprints.add(key);entries.push({id:newId(),courseId,status,location,credits,quantity:1,...(grade!==undefined?{grade}:{})});added++;
  }
 }
 return {state:decodeAcademic(JSON.stringify({...state,semesters,entries})),added,updated};
}
