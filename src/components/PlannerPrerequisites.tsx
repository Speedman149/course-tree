import {useMemo} from 'react';
import {Check,Clock,GitBranch,Info,Plus,ShieldCheck,TriangleAlert} from 'lucide-react';
import type {Course,Requirement} from '../types';
import type {CourseIndex} from '../lib/graph';
import {resolveCourseId} from '../lib/graph';
import {exemption,semesterLabel,type AcademicEntry,type AcademicState} from '../lib/academic';
import {AcademicStatusBadge} from './PlannerCourseCard';
import {createEligibilityEvaluator} from '../lib/planner-engine';
export default function PlannerPrerequisites({course,entry,state,index,onTree,onInspect}:{course:Course;entry:AcademicEntry;state:AcademicState;index:CourseIndex;onTree:(id:string)=>void;onInspect?:(id:string)=>void}){
 const evaluate=useMemo(()=>createEligibilityEvaluator(state,index),[state,index]);
 const saved=useMemo(()=>{const map=new Map<string,AcademicEntry[]>();for(const e of state.entries){if(e.archived||e.location==='wishlist')continue;const id=resolveCourseId(e.courseId,index)??e.courseId,rows=map.get(id)??[];rows.push(e);map.set(id,rows);}return map;},[state.entries,index]);
 const render=(r:Requirement,path:string):React.ReactNode=>{
 if(r.type!=='course')return <div className={`prerequisite-group prerequisite-${r.type}`} key={path}><strong>{r.type==='and'?'כל הדרישות הבאות · וגם':'אחת מהאפשרויות · או'}</strong>{r.items.map((child,n)=>render(child,path+'-'+n))}</div>;
 const id=resolveCourseId(r.courseId,index)??r.courseId,dependency=index.get(id),result=evaluate({...course,id:course.id+':'+path,requirements:r,requirementsStatus:'known'},entry),exempt=result.status==='confirmed'&&state.entries.some(e=>!e.archived&&e.location!=='wishlist'&&exemption(e)&&(resolveCourseId(e.courseId,index)??e.courseId)===id),Icon=result.status==='confirmed'?(exempt?ShieldCheck:Check):result.status==='projected'?Clock:dependency?TriangleAlert:Info;
 const leaf={...course,id:course.id+':'+path,requirements:r,requirementsStatus:'known' as const};
 // Ask the existing evaluator which saved records supply this leaf. No degree calculations or new academic policy.
 const evidence=(saved.get(id)??[]).filter(record=>{if(result.status!=='confirmed'&&result.status!=='projected')return false;const status=createEligibilityEvaluator({...state,entries:[record]},index)(leaf,entry).status;return status===result.status;});
 const label=result.status==='confirmed'?(exempt?'הושלם באמצעות פטור':'הושלם לפי ההיסטוריה'):result.status==='projected'?'בלימוד / מתוכנן · תחזית':!dependency||result.status==='unknown'?'מידע חלקי':'חסר במועד הנדרש';
 return <div className={`prerequisite-leaf ${result.status}`} key={path}><Icon size={17}/><div><strong>{dependency?.name??'קורס שאינו במאגר'}</strong><span><bdi dir="ltr">{id}</bdi> · {r.relation==='concurrent'?'מקצוע צמוד · באותו סמסטר או לפניו':'קדם · בסמסטר מוקדם יותר'}</span><small>{label}</small>{evidence.slice(0,3).map(record=><span className="prerequisite-evidence" key={record.id}><AcademicStatusBadge status={record.status}/><small>{state.semesters.find(s=>s.id===record.location)?semesterLabel(state.semesters.find(s=>s.id===record.location)!):record.location==='exemptions'?'רשימת פטורים':'ללא סמסטר'}</small></span>)}{evidence.length>3&&<small>עוד {evidence.length-3} רשומות מתאימות</small>}</div><div className="prerequisite-leaf-actions"><button type="button" onClick={()=>onTree(id)} aria-label={`הצגת ${id} בעץ`} title="הצג בעץ הקדמים"><GitBranch size={15}/></button>{onInspect&&<button type="button" onClick={()=>onInspect(id)} aria-label={`מידע והוספת ${id}`} title="מידע / הוספה לתכנון"><Plus size={15}/></button>}</div></div>;
 };
 return <div className="planner-prerequisite-visual">{course.requirements?render(course.requirements,'root'):<p>{course.requirementsStatus==='none'?'ללא דרישות קדם לפי המאגר':'מידע חלקי — בדקו במקור הרשמי'}</p>}</div>;
}
