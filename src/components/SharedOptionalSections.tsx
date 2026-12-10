import PlannerCourseCard from './PlannerCourseCard';
import {resolveCourseId,type CourseIndex} from '../lib/graph';
import type {ShareSections,SharedCourse} from '../lib/planner-public';

export default function SharedOptionalSections({sections,index,onCopy}:{sections?:ShareSections;index:CourseIndex;onCopy:(section:'wishlist'|'exemptions')=>void}){
 const render=(type:'wishlist'|'exemptions',rows:SharedCourse[])=>{const title=type==='wishlist'?'רשימת רצויים':'רשימת פטורים';return <section className="shared-optional-section" aria-label={title} key={type}><header><h2>{title} ({rows.length})</h2><button onClick={()=>onCopy(type)}>העתקת {title}</button></header>{type==='exemptions'&&<p>מידע מהשולח בלבד. הפטורים אינם אישור עבורכם; העתקתם דורשת בחירה ואישור אישי.</p>}<div className="shared-optional-courses">{rows.map((e,i)=>{const course=index.get(resolveCourseId(e.courseId,index)??e.courseId);return <PlannerCourseCard course={course} courseId={e.courseId} key={i} className="shared-course">{e.quantity>1&&<small>כמות: {e.quantity}</small>}{type==='exemptions'&&<small>{sections?.exemptions?.[i].type==='credit'?'פטור עם ניקוד לפי השולח':'פטור ללא ניקוד לפי השולח'}</small>}</PlannerCourseCard>;})}</div></section>;};
 return <>{sections?.wishlist?.length?render('wishlist',sections.wishlist):null}{sections?.exemptions?.length?render('exemptions',sections.exemptions):null}</>;
}
