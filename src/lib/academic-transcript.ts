import type {TranscriptChoice} from './transcript';
import {resolveCourseId,type CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
import {newId,decodeAcademic,exemption,semesterPeriod,type AcademicState,type AcademicStatus,type AcademicEntry,type Season,type Semester} from './academic';
/** Additive, provenance-aware import. Different numerical results are retained for
 * the common placement review; reimport never erases an existing attempt. */
export function importAcademicTranscript(state:AcademicState,choices:TranscriptChoice[],selected:ReadonlySet<string>,index:CourseIndex){
 const semesters=[...state.semesters],entries=[...state.entries],canonical=(id:string)=>resolveCourseId(id,index)??id;
 const byCourse=new Map<string,number[]>();entries.forEach((e,i)=>{const id=canonical(e.courseId),rows=byCourse.get(id)??[];rows.push(i);byCourse.set(id,rows);});
 const origin=(e:AcademicEntry)=>e.attemptSemester??e.sourceSemester??(!exemption(e)?semesters.find(s=>s.id===e.location):undefined),period=(term:Pick<Semester,'year'|'season'>|undefined)=>term?semesterPeriod({...term,id:'source'}):-1;
 let added=0,updated=0,conflicts=0,provenanceUpdates=0;
 for(const choice of choices){if(!selected.has(choice.key))continue;for(const row of choice.records){
  const courseId=canonical(row.sourceId);if(!/^\d{6,8}$/.test(courseId))continue;
  const match=/^(\d{4})-\d{4} (winter|spring|summer)$/.exec(row.semester),sourceSemester=match&&Number(match[1])>=1950&&Number(match[1])<=2200?{year:Number(match[1]),season:match[2] as Season}:undefined;
  const status:AcademicStatus=({passed:'completed',exemption:'exempt-credit','zero-exemption':'exempt-zero',failed:'failed',review:'review'} as const)[row.completion],isExemption=status==='exempt-credit'||status==='exempt-zero';
  const credits=status==='exempt-zero'?0:row.credits??undefined,grade=typeof row.numericGrade==='number'&&row.numericGrade>=0&&row.numericGrade<=100?row.numericGrade:undefined,candidates=byCourse.get(courseId)??[];
  // Exact results include archived attempts, so reimporting a resolved transcript
  // does not resurrect rejected placements or create another copy.
  let at=candidates.find(i=>entries[i].status===status&&entries[i].credits===credits&&entries[i].grade===grade&&period(origin(entries[i]))===period(sourceSemester));
  if(at===undefined)at=candidates.find(i=>!entries[i].archived&&entries[i].status===status&&(entries[i].credits??index.get(courseId)?.credits)===credits&&(grade===undefined||entries[i].grade===grade||entries[i].grade===undefined)&&period(origin(entries[i]))===period(sourceSemester));
  if(isExemption&&at===undefined)at=candidates.find(i=>!entries[i].sourceSemester&&!entries[i].attemptSemester&&entries[i].status===status&&(entries[i].credits??index.get(courseId)?.credits)===credits&&(grade===undefined||entries[i].grade===grade||entries[i].grade===undefined));
  if(at!==undefined){const previous=entries[at],next={...previous,...(previous.grade===undefined&&grade!==undefined?{grade}:{}),...(!previous.sourceSemester&&sourceSemester?{sourceSemester}:{})};if(previous.grade!==next.grade)updated++;if(!previous.sourceSemester&&next.sourceSemester)provenanceUpdates++;entries[at]=next;continue;}
  // Independent exemption awards retain the established explicit conflict report:
  // preserve the existing award and do not silently overwrite it on reimport.
  if(isExemption&&!repeatRule(index.get(courseId))){const existing=candidates.find(i=>!entries[i].archived&&exemption(entries[i]));if(existing!==undefined){conflicts++;continue;}}
  let location=isExemption?'exemptions':'unassigned';
  if(!isExemption&&sourceSemester){let term=semesters.find(s=>s.year===sourceSemester.year&&s.season===sourceSemester.season&&s.active!==false);if(!term){term={id:newId(),...sourceSemester};semesters.push(term);}location=term.id;}
  const entry:AcademicEntry={id:newId(),courseId,status,location,credits,quantity:1,...(grade!==undefined?{grade}:{}),...(sourceSemester?{sourceSemester}:{})};
  const rows=byCourse.get(courseId)??[];rows.push(entries.length);byCourse.set(courseId,rows);entries.push(entry);added++;
 }}
 return {state:!added&&!updated&&!provenanceUpdates&&state.version!==1?state:decodeAcademic(JSON.stringify({...state,semesters,entries})),added,updated,conflicts};
}