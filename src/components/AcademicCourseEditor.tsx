import {useAcademicTaskCommit} from '../lib/use-academic-task';
const plannerStyles=new URL('../planner.css',import.meta.url).href;
import {useMemo,useState} from 'react';
import {academicYearDraft,integerDraft} from '../lib/numeric-draft';
import {Check,Plus,Trash2} from 'lucide-react';
import ImportDialog from './ImportDialog';
import PlannerDestinationPicker from './PlannerDestinationPicker';
import PlannerCourseCard,{AcademicStatusPicker} from './PlannerCourseCard';
import {academicCatalogRoles} from '../lib/academic-catalog';
import type {DegreeCatalog} from '../types';
import {resolveCourseId,type CourseIndex} from '../lib/graph';
import {repeatRule} from '../lib/repeatable-courses';
import {STATUS_LABELS,completed,exemption,compatibleLocation,safeLocation,newId,semesterLabel,type AcademicEntry,type AcademicStatus} from '../lib/academic';
import type {AcademicStore} from '../lib/use-academic';
export default function AcademicCourseEditor({courseId,entryId,index,store,catalog,onClose}:{courseId:string;entryId?:string;index:CourseIndex;store:AcademicStore;catalog:DegreeCatalog|null;onClose:()=>void}){
 const finish=useAcademicTaskCommit(store.state,!!store.pendingReview,store.isReviewPending,onClose);
 const course=index.get(resolveCourseId(courseId,index)??courseId),entries=useMemo(()=>store.state.entries.filter(e=>(resolveCourseId(e.courseId,index)??e.courseId)===(course?.id??courseId)),[store.state.entries,index,course,courseId]);
 const initial=entries.find(e=>e.id===entryId)??entries.find(e=>!e.archived)??entries[0],current=store.state.currentSemester??'unassigned';
 const make=():AcademicEntry=>({id:newId(),courseId:course?.id??courseId,status:'planned',location:current,quantity:1});
 const [draft,setDraft]=useState<AcademicEntry>(()=>initial?{...initial}:make()),[error,setError]=useState(''),[locationNote,setLocationNote]=useState('');
 const [attemptYear,setAttemptYear]=useState(String(initial?.attemptSemester?.year??initial?.sourceSemester?.year??'')),[attemptSeason,setAttemptSeason]=useState(initial?.attemptSemester?.season??initial?.sourceSemester?.season??'winter'),[attemptChanged,setAttemptChanged]=useState(false),[quantity,setQuantity]=useState(String(initial?.quantity??1)),[grade,setGrade]=useState(String(initial?.grade??'')),[credits,setCredits]=useState(String(initial?.status==='exempt-zero'?'':initial?.credits??''));
 const resetDraft=(entry:AcademicEntry)=>{setDraft(entry);setAttemptYear(String(entry.attemptSemester?.year??entry.sourceSemester?.year??''));setAttemptSeason(entry.attemptSemester?.season??entry.sourceSemester?.season??'winter');setAttemptChanged(false);setQuantity(String(entry.quantity));setGrade(String(entry.grade??''));setCredits(String(entry.status==='exempt-zero'?'':entry.credits??''));setError('');};
 const existing=entries.some(e=>e.id===draft.id),rule=repeatRule(course),roles=academicCatalogRoles(course?.id??courseId,catalog,index).filter(r=>catalog?.electiveGroups.some(g=>g.id===r.id&&g.role!=='mandatory'));
 const save=()=>{
 const count=integerDraft(quantity,1,rule?.maxCountedOccurrences??1),year=attemptYear.trim()===''?undefined:academicYearDraft(attemptYear);
 if(count===null){setError(`הכמות צריכה להיות מספר שלם בין 1 ל־${rule?.maxCountedOccurrences??1}.`);return;}
 if(year===null){setError('שנת הניסיון צריכה להיות מספר שלם בין 1950 ל־2200.');return;}
 if(credits!==''&&(!Number.isFinite(Number(credits))||Number(credits)<0||Number(credits)>100)){setError('הניקוד צריך להיות מספר בין 0 ל־100.');return;}
 const entry:AcademicEntry={...draft,quantity:count,grade:grade===''?undefined:Number(grade),credits:draft.status==='exempt-zero'?0:credits===''?undefined:Number(credits),...(attemptChanged?{attemptSemester:year===undefined?undefined:{year,season:attemptSeason}}:{})};
 if(entry.grade!==undefined&&(!Number.isFinite(entry.grade)||entry.grade<0||entry.grade>100)){setError('הציון צריך להיות מספר בין 0 ל־100.');return;}
 if(!compatibleLocation(draft.status,draft.location,store.state.semesters)){setError('בחרו סמסטר מתאים לפני השמירה. אפשר ליצור סמסטר בתכנון.');return;}const original=entries.find(e=>e.id===draft.id);if(original&&original.status!==draft.status&&(completed(original)||original.status==='failed'||original.status==='in-progress')&&!window.confirm(`לשנות את הרשומה מ־${STATUS_LABELS[original.status]} ל־${STATUS_LABELS[draft.status]}? משמעותה בחישובי ההתקדמות תשתנה. הציון יישמר כל עוד לא מחקתם אותו במפורש.`))return;if(draft.location==='exemptions'&&!exemption(draft)){setError('רשימת פטורים מיועדת לרשומות פטור. בחרו סמסטר או רשימה אחרת.');return;}if(draft.location==='wishlist'&&(completed(draft)||draft.status==='in-progress'||draft.status==='failed')){setError('לשמירת היסטוריה אקדמית בחרו סמסטר או קורסים ללא סמסטר. רשימת רצויים מיועדת לתכנון בלבד.');return;}if(store.send({type:'put',entry})){finish();}else setError('לא ניתן לשמור את הרשומה. בדקו את מגבלות התכנון.');};
 return <ImportDialog closeLabel="סגירת פרטי הקורס" className="visual-course-dialog" title={course?.name??`קורס ${courseId}`} onClose={onClose} footer={<div className="cheesefork-footer-actions"><button data-dialog-close onClick={onClose}>ביטול</button><button className="cheesefork-primary" disabled={store.blocked!==null} onClick={save}><Check size={16}/>שמירה</button></div>}>
 <link rel="stylesheet" href={plannerStyles} precedence="planner"/><p className="academic-editor-code"><bdi>{course?.id??courseId}</bdi> · {course?.credits??'ניקוד לא ידוע'} נק״ז</p>
 {draft.archived&&<p className="planner-warning">זו רשומת היסטוריה לשחזור; היא אינה משתתפת בחישובים. אפשר להחזירה דרך היסטוריה לשחזור בתכנון.</p>}
 {draft.sourceSemester&&<p className="planner-small-note">סמסטר מקור: {semesterLabel({id:'source',...draft.sourceSemester})}. מידע מקור בלבד; המיקום שבחרתם נשמר בנפרד.</p>}
 {entries.length>0&&<label className="planner-field">רשומה לעריכה<select value={existing?draft.id:'new'} onChange={e=>resetDraft(e.target.value==='new'?make():{...entries.find(row=>row.id===e.target.value)!})}>{entries.map(e=><option key={e.id} value={e.id}>{STATUS_LABELS[e.status]} · {store.state.semesters.find(s=>s.id===e.location)?semesterLabel(store.state.semesters.find(s=>s.id===e.location)!):e.location==='wishlist'?'רצויים':'ללא סמסטר'}</option>)}<option value="new">ניסיון נוסף / רשומה חדשה</option></select></label>}
 <PlannerCourseCard course={course} courseId={courseId} entry={{...draft,quantity:integerDraft(quantity,1,rule?.maxCountedOccurrences??1)??draft.quantity,grade:grade===''?undefined:Number(grade),credits:draft.status==='exempt-zero'?0:credits===''?undefined:Number(credits)}} showFaculty/>
 <AcademicStatusPicker value={draft.status} review onChange={status=>{setError('');const location=safeLocation(status,draft.location,store.state);setLocationNote(location!==draft.location?'המיקום עודכן ליעד מתאים. הציון נשמר.':'');setDraft(previous=>({...previous,status,location}));}}/>
 <PlannerDestinationPicker state={store.state} index={index} status={draft.status} value={draft.location} onChange={location=>{setError('');setDraft(previous=>({...previous,location}));}} onCreate={semester=>store.send({type:'semester',semester})} label="מיקום הקורס" action="העבר לכאן"/>
 {(['completed','failed'].includes(draft.status)||exemption(draft))&&<details className="planner-requirement"><summary>סמסטר הניסיון לחישוב</summary><p className="planner-small-note">נשמר בנפרד מהמיקום על הלוח. הניסיון המתועד האחרון עם ציון משמש לממוצע המצטבר המקומי; חסר מידע על מועדי הבחינות.</p><label className="planner-field">שנת תחילת שנת הניסיון<input aria-label="שנת הניסיון" type="number" min={1950} max={2200} value={attemptYear} onChange={event=>{setAttemptYear(event.target.value);setAttemptChanged(true);}}/></label><label className="planner-field">עונת הניסיון<select aria-label="עונת הניסיון" value={attemptSeason} onChange={event=>{setAttemptSeason(event.target.value as typeof attemptSeason);setAttemptChanged(true);}}><option value="winter">חורף</option><option value="spring">אביב</option><option value="summer">קיץ</option></select></label></details>}
 {locationNote&&<p role="status" className="planner-small-note">{locationNote}</p>}
 {(['completed','failed'].includes(draft.status)||exemption(draft)||draft.grade!==undefined)&&<label className="planner-field">ציון סופי (רשות, נשמר במכשיר בלבד)<input aria-label="ציון הקורס" type="number" min={0} max={100} step="0.1" value={grade} onChange={e=>setGrade(e.target.value)}/></label>}
 {exemption(draft)&&<p className="planner-small-note">פטור מקורס מזוהה מוכר להשלמת המקצוע ולקדם שלו. פטור ללא נקודות אינו מקנה נק״ז לתואר; תנאים נוספים בקטלוג עדיין דורשים בדיקה. הציון נשמר בנפרד; פטורים אינם נכללים בממוצע הסמסטר המוצג, שאינו ממוצע רשמי.</p>}
 {rule&&<label className="planner-field">כמות מופעים מוכרים<input type="number" min={1} max={rule.maxCountedOccurrences} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}
 {(draft.status==='completed'||draft.status==='exempt-credit')&&<label className="planner-field">נק״ז למופע (ריק = קטלוג)<input aria-label="נקודות זכות מוכרות" type="number" step="0.5" min={0} max={100} value={credits} onChange={e=>setCredits(e.target.value)}/></label>}
 {roles.length>1&&<label className="planner-field">שיוך נק״ז לקבוצת בחירה<select aria-label="שיוך לקבוצת בחירה" value={draft.groupId??''} onChange={e=>{const groupId=e.target.value||undefined;setDraft(previous=>({...previous,groupId}));}}><option value="">טרם הוקצה — לא ייספר פעמיים</option>{roles.map(r=><option value={r.id} key={r.id}>{r.label}{r.conditional?' (תנאי הכרה לבדיקה)':''}</option>)}</select></label>}
 <p className="cheesefork-note">סימון אישי אדום בעץ נשמר בנפרד. רק השלמה או פטור מפורשים נחשבים להתקדמות אקדמית. רשומת כישלון אינה מקנה נק״ז ואינה מספקת קדמים.</p>
 {!course&&<p className="planner-warning">הקורס אינו במאגר הנוכחי; המספר נשמר וניתן לעריכה ולייצוא.</p>}
 {error&&<p role="alert" className="cheesefork-error">{error}</p>}
 {existing&&<button className="planner-danger" onClick={()=>{if(window.confirm('להסיר רק את הרשומה האקדמית הזו? סימוני העץ ויתר הניסיונות יישמרו.')){store.send({type:'remove',id:draft.id});onClose();}}}><Trash2 size={15}/>הסרת הרשומה</button>}
 {existing&&<button className="planner-inline-button" onClick={()=>resetDraft(make())}><Plus size={15}/>הוספת ניסיון נוסף</button>}
 </ImportDialog>;
}
