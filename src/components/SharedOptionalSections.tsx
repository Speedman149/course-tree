import type {CSSProperties} from 'react';
import {resolveCourseId,type CourseIndex} from '../lib/graph';
import type {ShareSections,SharedCourse} from '../lib/planner-public';
import {courseAppearance,facultyDisplayColor} from '../lib/faculty-colors';
export default function SharedOptionalSections({sections,index,onCopy}:{sections?:ShareSections;index:CourseIndex;onCopy:(section:'wishlist'|'exemptions')=>void}){
 const render=(type:'wishlist'|'exemptions',rows:SharedCourse[])=>{const title=type==='wishlist'?'רשימת משאלות':'רשימת פטורים';return <section className="shared-optional-section" aria-label={title} key={type}><header><h2>{title} ({rows.length})</h2><button onClick={()=>onCopy(type)}>העתקת {title}</button></header>{type==='exemptions'&&<p>מידע מהשולח בלבד. הפטורים אינם אישור עבורכם; העתקתם דורשת בחירה ואישור אישי.</p>}<div className="shared-optional-courses">{rows.map((e,i)=>{const course=index.get(resolveCourseId(e.courseId,index)??e.courseId),appearance=courseAppearance(course);return <article className="shared-course" key={i} style={{'--faculty-color':facultyDisplayColor(appearance.id)} as CSSProperties}><div><bdi>{e.courseId}</bdi>{e.quantity>1&&<span>×{e.quantity}</span>}</div><h3>{course?.name??'קורס שאינו במאגר הנוכחי'}</h3>{type==='exemptions'&&<small>{sections?.exemptions?.[i].type==='credit'?'פטור עם ניקוד לפי השולח':'פטור ללא ניקוד לפי השולח'}</small>}</article>;})}</div></section>;};
 return <>{sections?.wishlist?.length?render('wishlist',sections.wishlist):null}{sections?.exemptions?.length?render('exemptions',sections.exemptions):null}</>;
}
