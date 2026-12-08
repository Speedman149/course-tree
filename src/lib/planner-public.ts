import {decodeAcademic,normalizeSemesters,exemption,creditedEntries,entryCourse,semesterPeriod,type AcademicState,type AcademicEntry,type Semester} from './academic';
import type {CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
import type {PlanEnvelope} from './planner-transfer';
export const PUBLIC_SHARE_RECORD_LIMIT=6000;
export interface SharedCourse {courseId:string;quantity:number}
export interface SharedExemption extends SharedCourse {type:'credit'|'zero'}
export interface ShareSections {wishlist?:SharedCourse[];exemptions?:SharedExemption[]}
export interface ShareSelection {includeSemesters?:boolean;semesterIds?:readonly string[];wishlist?:boolean;exemptions?:boolean}
const courseId=(v:unknown)=>typeof v==='string'&&/^\d{6,8}$/.test(v);
export function validateShareSections(raw:unknown):ShareSections|undefined {
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['wishlist','exemptions'].includes(k)))throw Error('רשימות שיתוף לא תקינות');
 const result:ShareSections={};
 for(const key of ['wishlist','exemptions'] as const){const rows=(raw as Record<string,unknown>)[key];if(rows===undefined)continue;if(!Array.isArray(rows)||rows.length>3000)throw Error('רשימת שיתוף גדולה מדי');
  result[key]=rows.map(row=>{if(!row||typeof row!=='object'||Object.keys(row).some(k=>!['courseId','quantity',...(key==='exemptions'?['type']:[])].includes(k))||!courseId(row.courseId)||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>8||key==='exemptions'&&!['credit','zero'].includes(row.type))throw Error('קורס ברשימת שיתוף אינו תקין');return {courseId:row.courseId,quantity:row.quantity,...(key==='exemptions'?{type:row.type}:{})};}) as SharedCourse[]&SharedExemption[];
 }
 return result;
}
/** A public selection may contain only an inactive source option. Keep that source
 * label and flag without imposing the live planner's one-active-option invariant. */
export function decodePublicPlan(value:unknown):AcademicState {
 const plan=decodeAcademic(JSON.stringify(value)),raw=value as AcademicState,periods=new Map<number,number>();
 for(const s of raw.semesters){if(s.alternative!==undefined&&(!Number.isInteger(s.alternative)||s.alternative<1||s.alternative>64))throw Error('מספר אפשרות לא תקין');const period=semesterPeriod(s),count=(periods.get(period)??0)+(s.active===false?0:1);if(count>1)throw Error('אפשרות פעילה כפולה');periods.set(period,count);}
 const original=new Map(raw.semesters.map(s=>[s.id,s]));
 const semesters=plan.semesters.map(s=>{const source=original.get(s.id)!;return {...s,active:source.active!==false,...(source.alternative!==undefined?{alternative:source.alternative}:{})};});
 if(raw.currentSemester&&semesters.find(s=>s.id===raw.currentSemester)?.active===false)throw Error('סמסטר נוכחי לא פעיל');
 return {...plan,semesters,currentSemester:raw.currentSemester};
}
export function publicShare(state:AcademicState,catalogId:string,selection:ShareSelection={},index:CourseIndex=new Map()):PlanEnvelope {
 const semesters=selection.includeSemesters===false?[]:normalizeSemesters(state.semesters,state.currentSemester).filter(s=>!selection.semesterIds||selection.semesterIds.includes(s.id)),ids=new Set(semesters.map(s=>s.id));
 const entries=state.entries.filter(e=>!e.archived&&ids.has(e.location)).map(e=>({id:e.id,courseId:e.courseId,status:'planned' as const,location:e.location,quantity:e.quantity}));
 const sections:ShareSections={};
 if(selection.wishlist){const rows=new Map<string,SharedCourse>();for(const e of state.entries.filter(e=>!e.archived&&e.location==='wishlist')){const course=entryCourse(e,index),id=course?.id??e.courseId,max=repeatRule(course)?.maxCountedOccurrences??1;rows.set(id,{courseId:id,quantity:Math.min(max,(rows.get(id)?.quantity??0)+e.quantity)});}sections.wishlist=[...rows.values()];}
 if(selection.exemptions){const onlyExemptions={...state,entries:state.entries.filter(exemption)},rows=new Map<string,SharedExemption>();for(const e of creditedEntries(onlyExemptions,index)){const id=entryCourse(e,index)?.id??e.courseId,type=e.status==='exempt-credit'?'credit':'zero',key=id+':'+type;rows.set(key,{courseId:id,type,quantity:(rows.get(key)?.quantity??0)+e.quantity});}sections.exemptions=[...rows.values()];}
 const plan=decodePublicPlan({version:2,semesters,entries,currentSemester:ids.has(state.currentSemester??'')?state.currentSemester:null,legacyMigrated:true});
 return {format:'branchquest-plan',version:2,kind:'share',catalogId,plan,...(Object.keys(sections).length?{sections}:{})};
}
export function meaningfulShare(envelope:PlanEnvelope){return envelope.plan.semesters.length>0||!!envelope.sections?.wishlist?.length||!!envelope.sections?.exemptions?.length;}
