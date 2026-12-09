import {decodeAcademic,type AcademicState,type Semester} from '../../src/lib/academic';
import {buildCourseIndex} from '../../src/lib/graph';
import {planEnvelope} from '../../src/lib/planner-transfer';
import type {Course} from '../../src/types';
export const copyCourseId=(n:number)=>String(n).padStart(8,'0');
export const copyCourses=Array.from({length:40},(_,n)=>({id:copyCourseId(n+1),name:'קורס העתקה '+(n+1),faculty:'הפקולטה למדעי המחשב',credits:3,requirements:null,requirementsStatus:'none',source:{url:'https://portalex.technion.ac.il/ovv/#/details/2026/200/SM/'+copyCourseId(n+1)}})) as Course[];
copyCourses.push({...copyCourses[0],id:'03940803',name:'ספורט חוזר',credits:1});
export const copyIndex=buildCourseIndex(copyCourses);
export const copyRecipient=():AcademicState=>decodeAcademic(JSON.stringify({version:2,legacyMigrated:true,currentSemester:'w26',semesters:[{id:'w26',year:2026,season:'winter',active:true},{id:'s26',year:2026,season:'spring',active:true},{id:'s28',year:2028,season:'summer',active:true}],entries:[
{id:'completed',courseId:copyCourseId(1),status:'completed',location:'w26',quantity:1,grade:87,credits:3},
{id:'failed',courseId:copyCourseId(2),status:'failed',location:'w26',quantity:1,grade:42},
{id:'enrolled',courseId:copyCourseId(3),status:'in-progress',location:'w26',quantity:1},
{id:'exemption-credit',courseId:copyCourseId(4),status:'exempt-credit',location:'exemptions',quantity:1,grade:95,credits:2.5},
{id:'exemption-zero',courseId:copyCourseId(5),status:'exempt-zero',location:'exemptions',quantity:1,grade:93,credits:0},
{id:'personal-planned',courseId:copyCourseId(6),status:'planned',location:'s26',quantity:1,grade:77,credits:4},
{id:'archived-failure',courseId:copyCourseId(7),status:'failed',location:'w26',quantity:1,grade:47,archived:true},
{id:'review',courseId:copyCourseId(8),status:'review',location:'unassigned',quantity:1},
{id:'old-winter',courseId:copyCourseId(9),status:'planned',location:'w26',quantity:1},
{id:'old-spring',courseId:copyCourseId(10),status:'planned',location:'s26',quantity:1},
{id:'unrelated',courseId:copyCourseId(11),status:'planned',location:'s28',quantity:1},
{id:'wishlist',courseId:copyCourseId(12),status:'planned',location:'wishlist',quantity:1}]}));
export const emptyCopyRecipient=():AcademicState=>({version:2,legacyMigrated:true,currentSemester:null,semesters:[],entries:[]});
export const copyProtected=(s:AcademicState)=>s.entries.filter(e=>['completed','failed','enrolled','exemption-credit','exemption-zero','personal-planned','archived-failure','review','wishlist'].includes(e.id));
export function copyPlan(terms:(Omit<Semester,'id'>&{id?:string;courses:number[]})[]){const semesters=terms.map(({courses,id,...s},n)=>({...s,id:id??'source-'+n}));return planEnvelope({version:2,legacyMigrated:true,currentSemester:semesters.find(s=>s.active!==false)?.id??null,semesters,entries:terms.flatMap((s,n)=>s.courses.map((course,at)=>({id:'entry-'+n+'-'+at,courseId:copyCourseId(course),status:'planned' as const,location:semesters[n].id,quantity:1})))},'synthetic','share');}
