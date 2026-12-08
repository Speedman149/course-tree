import type {Course,CurriculumRequirement,DegreeCatalog,Requirement} from '../types';
import {resolveCourseId,type CourseIndex} from './graph';
import {academicCatalogRoles} from './academic-catalog';
import {mandatoryCourses} from './mandatory-courses';
import {activeEntry,exemption,prerequisiteCompletion,semesterPeriod,completed,creditedEntries,entryCredits,scheduled,type AcademicEntry,type AcademicState} from './academic';
export type Eligibility='confirmed'|'projected'|'missing'|'unknown';
export interface EligibilityResult {status:Eligibility;message:string;courseIds:string[]}
const messages:Record<Eligibility,string>={confirmed:'דרישות הקדם מסופקות לפי ההשלמות המתועדות',projected:'היתכנות עתידית בלבד — מותנית בהשלמת הקורסים המתוכננים',missing:'חסר קדם מוקדם או מקצוע צמוד',unknown:'המידע במאגר חלקי; יש לבדוק במקור הרשמי'};
/** One indexed academic context per state snapshot, reused by cards, search and details.
 * A new reducer state, catalog or course index creates new derived evidence. */
export function createEligibilityEvaluator(state:AcademicState,index:CourseIndex){
 const semesters=new Map(state.semesters.map(s=>[s.id,s])),active=new Set(state.entries.filter(e=>activeEntry(state,e)).map(e=>e.id));
 const byCourse=new Map<string,AcademicEntry[]>(),cache=new Map<string,EligibilityResult>();
 for(const e of state.entries){if(e.location==='wishlist'||e.status==='failed'||e.status==='review')continue;const id=resolveCourseId(e.courseId,index)??e.courseId,rows=byCourse.get(id)??[];rows.push(e);byCourse.set(id,rows);}
 const order=(location:string)=>{const s=semesters.get(location);return s?semesterPeriod(s):-1;};
 return (course:Course|undefined,entry:AcademicEntry):EligibilityResult=>{
  const key=JSON.stringify([course?.id,entry.id,entry.location]),cached=cache.get(key);if(cached)return cached;
  const targetSemester=semesters.get(entry.location),target=order(entry.location),rank=(s:Eligibility)=>['confirmed','projected','unknown','missing'].indexOf(s);
  const evaluate=(r:Requirement):EligibilityResult=>{
   if(r.type==='course'){
    const id=resolveCourseId(r.courseId,index)??r.courseId;
    const valid=(byCourse.get(id)??[]).filter(e=>{
     if(e.id===entry.id)return false;
     const s=semesters.get(e.location),inComparison=targetSemester?.active===false&&s&&semesterPeriod(s)===semesterPeriod(targetSemester);
     if(inComparison?e.location!==entry.location:!active.has(e.id))return false;
     // An exemption's transcript semester is an administrative placement, not when prior learning was taken.
     if(exemption(e)||(prerequisiteCompletion(e)&&!scheduled(e)))return true;
     const at=order(e.location);return target>=0&&at>=0&&(at<target||(r.relation==='concurrent'&&at===target));
    });
    const status:Eligibility=valid.some(prerequisiteCompletion)?'confirmed':valid.length?'projected':target<0?'unknown':'missing';
    return {status,message:`${r.relation==='concurrent'?'מקצוע צמוד (באותו סמסטר או לפניו)':'קדם (בסמסטר מוקדם יותר)'}: ${index.get(id)?.name??id}`,courseIds:[id]};
   }
   if(!r.items.length)return {status:'unknown',message:messages.unknown,courseIds:[]};
   const children=r.items.map(evaluate),statuses=children.map(c=>rank(c.status)),status=children[statuses.indexOf(r.type==='or'?Math.min(...statuses):Math.max(...statuses))].status;
   return {status,message:`(${children.map(c=>c.message).join(r.type==='and'?' וגם ':' או ')})`,courseIds:[...new Set(children.flatMap(c=>c.courseIds))]};
  };
  let result:EligibilityResult;
  if(!course||course.requirementsStatus==='unknown'||course.requirementsStatus==='unparsed'||(course.requirementsStatus!=='none'&&!course.requirements))result={status:'unknown',message:messages.unknown,courseIds:[]};
  else if(course.requirementsStatus==='none')result={status:'confirmed',message:'ללא דרישות קדם לפי הרשומה במאגר',courseIds:[]};
  else {const value=evaluate(course.requirements!);result={...value,message:`${messages[value.status]}. ${value.message}`};}
  cache.set(key,result);return result;
 };
}
/** Standalone callers get fresh evidence; mounted planner callers reuse a snapshot evaluator. */
export function semesterEligibility(course:Course|undefined,entry:AcademicEntry,state:AcademicState,index:CourseIndex):EligibilityResult{return createEligibilityEvaluator(state,index)(course,entry);}
export interface GroupProgress {id:string;name:string;completedCredits:number;enrolledCredits:number;plannedCredits:number;completedCount:number;projectedCount:number;creditsMin?:number;minimumCourses?:number;maximumCredits?:number;conditional:boolean;conditions:string[];courseIds:string[];unallocated:string[];members:{courseId:string;status:AcademicEntry['status'];allocated:boolean}[]}
export function degreeProgress(state:AcademicState,catalog:DegreeCatalog|null,index:CourseIndex){
 const entries=creditedEntries(state,index),totals={completed:0,enrolled:0,planned:0,unknown:0};
 for(const e of entries){const n=entryCredits(e,index);if(n===undefined){totals.unknown++;continue;}totals[completed(e)?'completed':e.status==='in-progress'?'enrolled':'planned']+=n;}
 if(!catalog||catalog.coverage.status==='inventory-only')return {totals,groups:[] as GroupProgress[],mandatory:[] as string[],missing:[] as string[],allocations:new Map<string,string[]>(),requirements:[] as RequirementProgress[]};
 const required=mandatoryCourses(catalog,index),mandatory=new Set(required.ids),allocations=new Map<string,string[]>(),membership=new Map<string,Set<string>>();
 const canonical=(id:string)=>resolveCourseId(id,index)??id;
 for(const e of entries){const id=canonical(e.courseId),roles=academicCatalogRoles(id,catalog,index).filter(r=>catalog.electiveGroups.some(g=>g.id===r.id&&g.role!=='mandatory')).map(r=>r.id);membership.set(id,new Set([...(mandatory.has(id)?['mandatory']:[]),...roles]));allocations.set(id,mandatory.has(id)?['mandatory']:roles);}
 const groups:GroupProgress[]=[{id:'mandatory',name:'קורסי חובה מפורשים',courseIds:required.ids,completedCredits:0,enrolledCredits:0,plannedCredits:0,completedCount:0,projectedCount:0,minimumCourses:required.ids.length,conditional:required.partial,conditions:required.partial?['רשימת החובה חלקית — אין אישור זכאות']:[],unallocated:[],members:[]}];
 for(const g of catalog.electiveGroups.filter(g=>g.role!=='mandatory'))groups.push({id:g.id,name:g.name,courseIds:g.courseIds.map(canonical),completedCredits:0,enrolledCredits:0,plannedCredits:0,completedCount:0,projectedCount:0,creditsMin:g.creditsMin,minimumCourses:g.minimumCourses,maximumCredits:g.maximumCredits,conditional:g.conditions.length>0,conditions:g.conditions,unallocated:[],members:[]});
 const counted=new Map<string,Set<string>>();
 for(const e of entries){
  const id=canonical(e.courseId),choices=allocations.get(id)??[],selected=choices.includes(e.groupId??'')?e.groupId:choices.length===1?choices[0]:undefined;
  for(const group of groups)if(membership.get(id)?.has(group.id)){group.members.push({courseId:id,status:e.status,allocated:selected===group.id});if(!group.courseIds.includes(id))group.courseIds.push(id);}
  if(!selected){for(const g of groups)if(choices.includes(g.id))g.unallocated.push(id);continue;}
  const g=groups.find(g=>g.id===selected);if(!g)continue;
  const credit=entryCredits(e,index)??0;
  if(completed(e))g.completedCredits+=credit;else if(e.status==='in-progress')g.enrolledCredits+=credit;else g.plannedCredits+=credit;
  const seen=counted.get(g.id)??new Set<string>();
  // Repeat quantities carry credits, but a named course satisfies one distinct-course requirement.
  if(!seen.has(id)){g.projectedCount++;if(completed(e))g.completedCount++;seen.add(id);counted.set(g.id,seen);}
 }
 for(const g of groups)g.unallocated=[...new Set(g.unallocated)];
 const requirements=(catalog.requirementRules??[]).map(r=>evaluateDegreeRequirement(r,entries,catalog,index,groups));
 return {totals,groups,mandatory:required.ids,missing:required.missing,allocations,requirements};
}
export type RequirementStatus='met'|'unmet'|'unknown';
export interface RequirementProgress {label:string;status:RequirementStatus;children:RequirementProgress[];ids:string[]}
/** Recursive catalog rules remain independent checks, never extra credit pools.
 * Conditions, substitutions and overlapping alternatives need authoritative/manual review. */
export function evaluateDegreeRequirement(r:CurriculumRequirement,entries:AcademicEntry[],catalog:DegreeCatalog,index:CourseIndex,groups:GroupProgress[],projected=false):RequirementProgress {
 const canonical=(id:string)=>resolveCourseId(id,index)??id,eligible=entries.filter(e=>projected||completed(e));
 const result=(status:RequirementStatus,children:RequirementProgress[]=[],ids:string[]=[]):RequirementProgress=>({label:r.label??(r.type==='course'?(index.get(canonical(r.courseId))?.name??r.courseId):r.type==='group'?(catalog.electiveGroups.find(g=>g.id===r.groupId)?.name??r.groupId):r.type==='condition'?r.text:r.type==='substitution'?'חלופות זיכוי — נדרשת בדיקה':r.type==='all'?'כל הדרישות':r.type==='any'?'אחת מהחלופות':'בחירה מתוך הקבוצה'),status,children,ids});
 if(r.type==='course'){const id=canonical(r.courseId);return result(eligible.some(e=>canonical(e.courseId)===id)?'met':'unmet',[],[id]);}
 if(r.type==='condition'||r.type==='substitution')return result('unknown');
 if(r.type==='group'){
  const g=groups.find(g=>g.id===r.groupId);if(!g||g.conditional||(!g.creditsMin&&!g.minimumCourses))return result('unknown');
  const credits=Math.min(g.maximumCredits??Infinity,g.completedCredits+(projected?g.enrolledCredits+g.plannedCredits:0)),count=projected?g.projectedCount:g.completedCount,definition=catalog.electiveGroups.find(x=>x.id===r.groupId),required=(definition?.requiredCourseIds??[]).every(id=>eligible.some(e=>canonical(e.courseId)===canonical(id)));
  return result(required&&credits>=(g.creditsMin??0)&&count>=(g.minimumCourses??0)?'met':g.unallocated.length?'unknown':'unmet',[],g.courseIds);
 }
 const children=r.items.map(child=>evaluateDegreeRequirement(child,entries,catalog,index,groups,projected)),ids=[...new Set(children.flatMap(c=>c.ids))];
 if(r.type==='all')return result(children.every(c=>c.status==='met')?'met':children.some(c=>c.status==='unmet')?'unmet':'unknown',children,ids);
 if(r.type==='any')return result(children.some(c=>c.status==='met')?'met':children.some(c=>c.status==='unknown')?'unknown':'unmet',children,ids);
 if(children.some(c=>c.status==='unknown')||new Set(children.flatMap(c=>c.ids)).size!==children.flatMap(c=>c.ids).length||(!r.minimumCourses&&!r.minimumCredits))return result('unknown',children,ids);
 const credit=eligible.filter(e=>ids.includes(canonical(e.courseId))).reduce((n,e)=>n+(entryCredits(e,index)??0),0);
 return result(children.filter(c=>c.status==='met').length>=(r.minimumCourses??0)&&credit>=(r.minimumCredits??0)?'met':'unmet',children,ids);
}
export function semesterCreditTotal(state:AcademicState,location:string,index:CourseIndex){
 let credits=0,unknown=0;for(const e of creditedEntries(state,index).filter(e=>e.location===location)){const n=entryCredits(e,index);if(n===undefined)unknown++;else credits+=n;}return {credits,unknown};
}
export function duplicateCourseIds(state:AcademicState,index:CourseIndex){const seen=new Set<string>(),duplicate=new Set<string>();for(const e of state.entries.filter(e=>activeEntry(state,e)&&e.status!=='failed'&&e.status!=='review'&&e.location!=='wishlist')){const id=resolveCourseId(e.courseId,index)??e.courseId;if(seen.has(id))duplicate.add(id);seen.add(id);}return duplicate;}

/** A column previews its own option, without combining alternative arrangements. */
export function semesterSummary(state:AcademicState,location:string,index:CourseIndex){
 const rows=state.entries.filter(e=>e.location===location);
 const local:AcademicState={...state,semesters:state.semesters.map(s=>({...s,active:s.id===location||!state.semesters.some(t=>t.id===location&&semesterPeriod(t)===semesterPeriod(s))})),entries:rows};
 const entries=creditedEntries(local,index);let completedCredits=0,enrolledCredits=0,plannedCredits=0,unknown=0,weight=0,weighted=0;
 for(const e of entries){const credits=entryCredits(e,index);if(credits===undefined){unknown++;continue;}if(completed(e))completedCredits+=credits;else if(e.status==='in-progress')enrolledCredits+=credits;else plannedCredits+=credits;}
 for(const e of rows){if(e.grade===undefined||!['completed','failed'].includes(e.status))continue;const course=index.get(resolveCourseId(e.courseId,index)??e.courseId),credits=e.credits??course?.credits;if(credits!==undefined&&credits>0){weight+=credits;weighted+=e.grade*credits;}}
 return {count:rows.length,completedCredits,enrolledCredits,plannedCredits,unknown,average:weight>0?weighted/weight:undefined};
}
