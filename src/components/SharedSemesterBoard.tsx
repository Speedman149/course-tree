import {useMemo} from 'react';
import PlannerCourseCard from './PlannerCourseCard';
import type {AcademicState} from '../lib/academic';
import {entryCourse,semesterLabel} from '../lib/academic';
import type {CourseIndex} from '../lib/graph';

/** Arrangement only: no academic evaluator, progress store, editing, or drag provider. */
export default function SharedSemesterBoard({plan,index,onCopy}:{plan:AcademicState;index:CourseIndex;onCopy?:(id:string)=>void}){
 const rows=useMemo(()=>{const groups=new Map<string,typeof plan.entries>();for(const e of plan.entries){const group=groups.get(e.location)??[];group.push(e);groups.set(e.location,group);}return groups;},[plan]);
 return <div className="shared-semesters" role="region" tabIndex={0} aria-label="סידור הסמסטרים המשותף">{plan.semesters.map(s=>{const entries=rows.get(s.id)??[],known=entries.map(e=>({entry:e,course:entryCourse(e,index)})),total=known.reduce((sum,{entry,course})=>sum+(course?.credits??0)*entry.quantity,0),partial=known.some(({course})=>course?.credits===undefined);return <section className="shared-semester" key={s.id} data-shared-semester={s.id}><header><h2>{semesterLabel(s)}</h2><p>{entries.length} קורסים · {total} נק״ז{partial?' (ניקוד חלקי)':''}</p>{s.alternative&&<small>{s.active===false?'אפשרות להשוואה':'אפשרות פעילה'}</small>}{onCopy&&<button className="shared-semester-copy" onClick={()=>onCopy(s.id)}>העתק סמסטר</button>}</header><div className="shared-semester-courses" role="region" tabIndex={entries.length?0:undefined} aria-label={`קורסים בסמסטר ${semesterLabel(s)}`}>{known.map(({entry,course})=><PlannerCourseCard key={entry.id} course={course} courseId={entry.courseId} className="shared-course" showFaculty>{entry.quantity>1&&<small>כמות: {entry.quantity}</small>}</PlannerCourseCard>)}{!entries.length&&<p className="shared-empty">סמסטר ריק</p>}</div></section>;})}{!plan.semesters.length&&<p>אין סמסטרים בתוכנית הזו.</p>}</div>;
}
