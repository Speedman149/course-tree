import {activeEntry,entryCourse,exemption,semesterPeriod,type AcademicEntry,type AcademicState} from './academic';
import type {CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';

/** Numeric failures use the course weight even when no degree credit was awarded.
 * Graded credit exemptions opt in for local cumulative/exemption estimates only;
 * semester averages retain their existing policy. Zero-credit exemptions never qualify. */
export function gradeWeight(e:AcademicEntry,index:CourseIndex,includeExemptions=false):number|undefined {
 if(e.location==='wishlist'||!(['completed','failed'].includes(e.status)||includeExemptions&&e.status==='exempt-credit'))return undefined;
 const course=entryCourse(e,index),credits=e.status==='failed'?(e.credits&&e.credits>0?e.credits:course?.credits):(e.credits??course?.credits);
 return credits!==undefined&&Number.isFinite(credits)&&credits>0?credits:undefined;
}
export function weightedGradeAverage(entries:readonly AcademicEntry[],index:CourseIndex,includeExemptions=false){
 let weighted=0,weight=0,count=0;const seen=new Set<string>();
 for(const e of entries){const credits=gradeWeight(e,index,includeExemptions);if(e.grade===undefined||!Number.isFinite(e.grade)||credits===undefined)continue;const course=entryCourse(e,index),quantity=Math.min(e.quantity,repeatRule(course)?.maxCountedOccurrences??1),key=JSON.stringify([course?.id??e.courseId,e.location,e.grade,credits,quantity]);if(seen.has(key))continue;seen.add(key);weighted+=e.grade*credits*quantity;weight+=credits*quantity;count+=quantity;}
 return {average:weight?weighted/weight:undefined,weight,count};
}

/** Latest recorded term wins for ordinary retakes. Conflicting/undated competing
 * attempts are omitted rather than guessed; repeatable subjects keep their cap. */
function estimateAverage(entries:readonly AcademicEntry[],index:CourseIndex,period:(e:AcademicEntry)=>number){
 const groups=new Map<string,AcademicEntry[]>();let ambiguous=0,missingGrades=0,missingWeights=0;
 for(const e of entries){const id=entryCourse(e,index)?.id??e.courseId,rows=groups.get(id)??[];rows.push(e);groups.set(id,rows);}
 const selected:AcademicEntry[]=[],signature=(e:AcademicEntry)=>JSON.stringify([e.grade,gradeWeight(e,index,true),e.quantity]);
 const choose=(rows:AcademicEntry[])=>{if(new Set(rows.map(signature)).size!==1){ambiguous++;return undefined;}return rows[0];};
 for(const rows of groups.values()){
  const rule=repeatRule(entryCourse(rows[0],index)),byTerm=new Map<number,AcademicEntry[]>();
  for(const e of rows){const key=period(e),group=byTerm.get(key)??[];group.push(e);byTerm.set(key,group);}
  if(!rule){
   if(byTerm.size>1&&byTerm.has(-1)&&new Set(rows.map(signature)).size>1){ambiguous++;continue;}
   const e=choose(byTerm.get(Math.max(...byTerm.keys()))!);if(e)selected.push(e);
  }else{
   let remaining=rule.maxCountedOccurrences;
   for(const term of [...byTerm.keys()].sort((a,b)=>b-a)){
    if(term===-1&&byTerm.size>1){ambiguous++;continue;}
    const e=choose(byTerm.get(term)!);if(e&&remaining>0){const quantity=Math.min(e.quantity,remaining);selected.push({...e,quantity});remaining-=quantity;}
   }
  }
 }
 for(const e of selected){if(e.grade===undefined)missingGrades++;else if(gradeWeight(e,index,true)===undefined)missingWeights++;}
 return {...weightedGradeAverage(selected,index,true),ambiguous,missingGrades,missingWeights};
}

/** One memoizable snapshot supplies both private local estimates. An exemption's
 * visible location never creates a new attempt: only its source term is chronology.
 * Inactive placements are excluded from averages, independently of degree recognition. */
export function academicAverages(state:AcademicState,index:CourseIndex){
 const semesters=new Map(state.semesters.map(s=>[s.id,s])),entries:AcademicEntry[]=[],exemptions:AcademicEntry[]=[];
 for(const e of state.entries){
  if(e.location==='wishlist'||semesters.get(e.location)?.active===false||!activeEntry(state,e))continue;
  if(exemption(e)){
   if(e.grade===undefined||gradeWeight(e,index,true)===undefined)continue;
   exemptions.push(e);entries.push(e);
  }else if(['completed','failed'].includes(e.status))entries.push(e);
 }
 const period=(e:AcademicEntry)=>{const term=exemption(e)?e.sourceSemester:semesters.get(e.location);return term?semesterPeriod({...term,id:'grade-term'}):-1;};
 return {cumulative:estimateAverage(entries,index,period),exemptions:estimateAverage(exemptions,index,period)};
}
export function cumulativeAverage(state:AcademicState,index:CourseIndex){return academicAverages(state,index).cumulative;}
