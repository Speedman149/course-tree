import {activeEntry,entryCourse,exemption,semesterPeriod,type AcademicEntry,type AcademicState} from './academic';
import type {CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';

/** Failures carry a grade weight even when they award no degree credit. */
export function gradeWeight(e:AcademicEntry,index:CourseIndex,includeExemptions=false):number|undefined {
 if(e.archived||e.location==='wishlist'||!(['completed','failed'].includes(e.status)||includeExemptions&&e.status==='exempt-credit'))return undefined;
 const course=entryCourse(e,index),credits=e.status==='failed'?(e.credits!==undefined&&e.credits>0?e.credits:course?.credits):(e.credits??course?.credits);
 return credits!==undefined&&Number.isFinite(credits)&&credits>0?credits:undefined;
}
const numericGrade=(e:AcademicEntry)=>typeof e.grade==='number'&&Number.isFinite(e.grade)&&e.grade>=0&&e.grade<=100;
const termKey=(term:AcademicEntry['attemptSemester'])=>term?semesterPeriod({...term,id:'attempt'}):-1;
export function academicAttemptPeriod(e:AcademicEntry,state:AcademicState):number {
 return termKey(e.attemptSemester??e.sourceSemester??(!exemption(e)?state.semesters.find(s=>s.id===e.location):undefined));
}
export interface AverageAuditRow {recordId:string;courseId:string;status:AcademicEntry['status'];grade?:number;location:string;attemptPeriod:number;gradeWeight?:number;quantity:number;included:boolean;reason:string;effectiveWeight:number;numerator:number}
interface Estimate {average:number|undefined;weight:number;count:number;ambiguous:number;missingGrades:number;missingWeights:number}

/** One selection policy for both sides of the fraction. Missing grades are removed
 * before retake selection; an ungraded newer registration never erases a grade.
 * Distinct unresolved grades in the same recorded term remain explicitly ambiguous. */
function estimateAverage(entries:readonly AcademicEntry[],index:CourseIndex,period:(e:AcademicEntry)=>number,includeExemptions:boolean,audit?:AverageAuditRow[]):Estimate {
 const groups=new Map<string,AcademicEntry[]>(),reasons=new Map<AcademicEntry,string>(),amounts=new Map<AcademicEntry,number>();let ambiguous=0,missingGrades=0,missingWeights=0;
 for(const e of entries){
  const id=entryCourse(e,index)?.id??e.courseId;
  if(e.archived)reasons.set(e,'archived-history');
  else if(e.location==='wishlist'||!(['completed','failed'].includes(e.status)||includeExemptions&&e.status==='exempt-credit'))reasons.set(e,'ineligible-status');
  else if(!numericGrade(e)){reasons.set(e,'missing-grade');missingGrades++;}
  else if(gradeWeight(e,index,includeExemptions)===undefined){reasons.set(e,'missing-positive-weight');missingWeights++;}
  else {const rows=groups.get(id)??[];rows.push(e);groups.set(id,rows);}
 }
 const signature=(e:AcademicEntry)=>JSON.stringify([e.grade,gradeWeight(e,index,includeExemptions),Math.min(e.quantity,repeatRule(entryCourse(e,index))?.maxCountedOccurrences??1)]);
 for(const rows of groups.values()){
  const rule=repeatRule(entryCourse(rows[0],index)),byTerm=new Map<number,AcademicEntry[]>();
  for(const e of rows){const key=period(e),group=byTerm.get(key)??[];group.push(e);byTerm.set(key,group);reasons.set(e,'earlier-graded-attempt');}
  if(!rule&&byTerm.size>1&&byTerm.has(-1)&&new Set(rows.map(signature)).size>1){ambiguous++;for(const e of rows)reasons.set(e,'unknown-attempt-chronology');continue;}
  let remaining=rule?.maxCountedOccurrences??1;
  for(const term of [...byTerm.keys()].sort((a,b)=>b-a)){
   if(remaining<=0)break;const group=byTerm.get(term)!;
   if(rule&&term===-1&&byTerm.size>1){ambiguous++;for(const e of group)reasons.set(e,'unknown-attempt-chronology');continue;}
   if(rule){
    const copies=new Map<string,AcademicEntry[]>();for(const e of group){const key=e.sourceSemester?signature(e):signature(e)+':'+e.id,rows=copies.get(key)??[];rows.push(e);copies.set(key,rows);}
    const candidates=[...copies.values()].map(rows=>rows[0]),requested=candidates.reduce((n,e)=>n+Math.min(e.quantity,rule.maxCountedOccurrences),0);
    if(new Set(candidates.map(e=>JSON.stringify([e.grade,gradeWeight(e,index,includeExemptions)]))).size>1&&requested>remaining){ambiguous++;for(const e of group)reasons.set(e,'ambiguous-repeat-cap');continue;}
    for(const rows of copies.values()){const selected=rows[0],credits=gradeWeight(selected,index,includeExemptions);for(const e of rows)reasons.set(e,e===selected?'included':'identical-grade-copy');if(credits===undefined){missingWeights++;reasons.set(selected,'missing-positive-weight');continue;}const quantity=Math.min(selected.quantity,remaining);if(quantity>0){amounts.set(selected,quantity);remaining-=quantity;}}
    continue;
   }
   if(new Set(group.map(signature)).size!==1){ambiguous++;for(const e of group)reasons.set(e,'conflicting-graded-attempts');if(!rule)break;continue;}
   const selected=group[0],credits=gradeWeight(selected,index,includeExemptions);
   for(const e of group)reasons.set(e,e===selected?'included':'identical-grade-copy');
   if(credits===undefined){missingWeights++;reasons.set(selected,'missing-positive-weight');if(!rule)break;continue;}
   const quantity=Math.min(selected.quantity,remaining);amounts.set(selected,quantity);remaining-=quantity;
   if(!rule)break;
  }
 }
 let numerator=0,weight=0,count=0;
 for(const e of entries){const quantity=amounts.get(e)??0,credits=gradeWeight(e,index,includeExemptions),effectiveWeight=quantity*(credits??0),contribution=quantity>0?e.grade!*effectiveWeight:0;numerator+=contribution;weight+=effectiveWeight;count+=quantity;
  if(audit)audit.push({recordId:e.id,courseId:entryCourse(e,index)?.id??e.courseId,status:e.status,grade:e.grade,location:e.location,attemptPeriod:period(e),gradeWeight:credits,quantity:e.quantity,included:quantity>0,reason:reasons.get(e)??'ineligible',effectiveWeight,numerator:contribution});
 }
 return {average:weight?numerator/weight:undefined,weight,count,ambiguous,missingGrades,missingWeights};
}
/** A semester uses its own assigned records and keeps the established exclusion
 * of exemptions. Genuine conflicting same-term grades need explicit review. */
export function weightedGradeAverage(entries:readonly AcademicEntry[],index:CourseIndex,includeExemptions=false){
 const result=estimateAverage(entries,index,()=>0,includeExemptions);return {average:result.average,weight:result.weight,count:result.count};
}
function averageSnapshot(state:AcademicState,index:CourseIndex,trace=false){
 const semesters=new Map(state.semesters.map(s=>[s.id,s])),entries:AcademicEntry[]=[],exemptions:AcademicEntry[]=[],cumulativeAudit:AverageAuditRow[]=[],exemptionAudit:AverageAuditRow[]=[];
 const period=(e:AcademicEntry)=>termKey(e.attemptSemester??e.sourceSemester??(!exemption(e)?semesters.get(e.location):undefined));
 for(const e of state.entries){
  if(e.archived||e.location==='wishlist'||semesters.get(e.location)?.active===false||!activeEntry(state,e)){
   if(trace){const row:AverageAuditRow={recordId:e.id,courseId:entryCourse(e,index)?.id??e.courseId,status:e.status,grade:e.grade,location:e.location,attemptPeriod:period(e),gradeWeight:gradeWeight(e,index,true),quantity:e.quantity,included:false,reason:e.archived?'archived-history':e.location==='wishlist'?'wishlist':'inactive-alternative',effectiveWeight:0,numerator:0};cumulativeAudit.push(row);if(exemption(e))exemptionAudit.push(row);}continue;
  }
  entries.push(e);if(exemption(e))exemptions.push(e);
 }
 return {cumulative:estimateAverage(entries,index,period,true,trace?cumulativeAudit:undefined),exemptions:estimateAverage(exemptions,index,period,true,trace?exemptionAudit:undefined),cumulativeAudit,exemptionAudit};
}
export function academicAverages(state:AcademicState,index:CourseIndex){const {cumulative,exemptions}=averageSnapshot(state,index);return {cumulative,exemptions};}
/** On-demand local diagnostic; never included in public sharing or analytics. */
export function academicAverageAudit(state:AcademicState,index:CourseIndex){return averageSnapshot(state,index,true);}
export function cumulativeAverage(state:AcademicState,index:CourseIndex){return academicAverages(state,index).cumulative;}