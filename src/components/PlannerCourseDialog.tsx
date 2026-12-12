import {integerDraft} from '../lib/numeric-draft';
import {useAcademicTaskCommit} from '../lib/use-academic-task';
import {useEffect,useMemo,useState} from 'react';
import {BookOpen,Check,Clock,ExternalLink,GitBranch,Heart,Info,Plus,ShieldCheck,TriangleAlert} from 'lucide-react';
import type {CourseIndex} from '../lib/graph';
import {resolveCourseId} from '../lib/graph';
import {officialSourceURL} from '../lib/urls';
import {repeatRule} from '../lib/repeatable-courses';
import {compatibleLocation,safeLocation,exemption,newId,type AcademicEntry,type AcademicStatus} from '../lib/academic';
import {createEligibilityEvaluator} from '../lib/planner-engine';
import {eligibilityLabel} from '../lib/planner-presentation';
import type {AcademicStore} from '../lib/use-academic';
import ImportDialog from './ImportDialog';
import PlannerCourseCard,{AcademicStatusPicker} from './PlannerCourseCard';
import PlannerDestinationPicker,{locationLabel} from './PlannerDestinationPicker';
import PlannerPrerequisites from './PlannerPrerequisites';
interface Props {courseId:string;entry?:AcademicEntry;index:CourseIndex;store:AcademicStore;destination?:string;onEdit:(id:string,entryId?:string)=>void;onTree:(id:string)=>void;onClose:()=>void;onAdded:()=>void;onInspect?:(id:string)=>void}
export default function PlannerCourseDialog({courseId,entry,index,store,destination,onEdit,onTree,onClose,onAdded}:Props){
 const {state}=store,id=resolveCourseId(courseId,index)??courseId,course=index.get(id),[location,setLocation]=useState(destination??state.currentSemester??state.semesters[0]?.id??'unassigned'),[choosing,setChoosing]=useState(!destination),[grade,setGrade]=useState(''),[credits,setCredits]=useState(''),[quantity,setQuantity]=useState('1'),[status,setStatus]=useState<AcademicStatus>(destination==='exemptions'?'exempt-zero':'planned'),[note,setNote]=useState(''),[error,setError]=useState(''),[inspected,setInspected]=useState<string|null>(null);
 const finish=useAcademicTaskCommit(state,!!store.pendingReview,store.isReviewPending,()=>{onAdded();onClose();});
 const evaluate=useMemo(()=>createEligibilityEvaluator(state,index),[state,index]);
 const preview=useMemo<AcademicEntry>(()=>entry??{id:'course-preview',courseId:id,quantity:integerDraft(quantity,1,100)??1,status,location},[entry,id,status,location,quantity]);
 const eligibility=useMemo(()=>evaluate(course,preview),[evaluate,course,preview]),rule=repeatRule(course),source=officialSourceURL(course?.source.url),existing=state.entries.filter(e=>!e.archived&&(resolveCourseId(e.courseId,index)??e.courseId)===id),valid=compatibleLocation(status,location,state.semesters),EligibilityIcon=eligibility.status==='confirmed'?Check:eligibility.status==='projected'?Clock:eligibility.status==='unknown'?Info:TriangleAlert;
 useEffect(()=>{if(!entry&&!['wishlist','unassigned','exemptions'].includes(location)&&!state.semesters.some(s=>s.id===location)){setLocation(safeLocation(status,'unassigned',state));setChoosing(true);setError('סמסטר היעד אינו קיים עוד. בחרו יעד חדש להוספה.');}},[entry,location,status,state]);
 const changeStatus=(next:AcademicStatus)=>{setStatus(next);setError('');const target=safeLocation(next,location,state);setLocation(target);setNote(target!==location?'היעד עודכן למיקום שמתאים למצב האקדמי שבחרתם.':'');if(!target)setChoosing(true);};
 const add=(where=location,selectedStatus=status)=>{
 const count=integerDraft(quantity,1,rule?.maxCountedOccurrences??1);
 if(count===null){setError(`הכמות צריכה להיות מספר שלם בין 1 ל־${rule?.maxCountedOccurrences??1}.`);return;}
 if(!compatibleLocation(selectedStatus,where,state.semesters)){setError('בחרו יעד מתאים למצב האקדמי.');setChoosing(true);return;}
 if(where!=='wishlist'&&where!=='unassigned'&&!state.semesters.some(s=>s.id===where)&&!rule&&state.entries.some(e=>!e.archived&&(resolveCourseId(e.courseId,index)??e.courseId)===id&&e.location===where&&e.status===selectedStatus)){setError('הקורס כבר נמצא ביעד הזה. אפשר לערוך את הרשומה הקיימת.');return;}
 if(grade!==''&&(!Number.isFinite(Number(grade))||Number(grade)<0||Number(grade)>100)){setError('הציון צריך להיות מספר בין 0 ל־100.');return;}
 if(credits!==''&&(!Number.isFinite(Number(credits))||Number(credits)<0||Number(credits)>100)){setError('הניקוד צריך להיות מספר בין 0 ל־100.');return;}
 const record:AcademicEntry={id:newId(),courseId:id,quantity:count,location:where,status:selectedStatus,...(selectedStatus==='exempt-zero'?{credits:0}:credits!==''?{credits:Number(credits)}:{}),...(grade!==''?{grade:Number(grade)}:{})};
 if(store.send({type:'put',entry:record})){finish();}else setError('לא ניתן לשמור את הקורס. בדקו את האחסון ואת מגבלות התכנון.');
 };
 return <><ImportDialog className="visual-course-dialog" icon={<BookOpen size={21}/>} closeLabel="סגירת פרטי הקורס" title={course?.name??`קורס ${id}`} onClose={onClose} footer={<div className="planner-course-dialog-actions">{entry?<><button data-dialog-close onClick={onClose}>סגירה</button><button onClick={()=>{onClose();onTree(id);}}><GitBranch size={15}/>הצגה בעץ</button><button className="cheesefork-primary" onClick={()=>{onEdit(id,entry.id);}}>עריכה / העברה</button></>:<><button className="cheesefork-primary" disabled={store.blocked!==null||!valid} onClick={()=>add()}><Plus size={16}/>הוספה</button>{compatibleLocation(status,'wishlist',state.semesters)&&<button onClick={()=>add('wishlist')}><Heart size={15}/>לרשימת רצויים</button>}<span className="course-add-destination">{locationLabel(state,location)}</span></>}</div>}>
 <PlannerCourseCard course={course} courseId={id} entry={entry} showFaculty/>
 {!entry&&<><div className="visual-field-heading"><strong>מצב אקדמי</strong><span>ברירת מחדל: מתוכנן</span></div><AcademicStatusPicker value={status} onChange={changeStatus} label="מצב אקדמי להוספה"/>
 {(['completed','failed','exempt-credit','exempt-zero'].includes(status)||grade!=='')&&<div className="academic-numeric-fields"><label className="planner-field">ציון סופי (רשות, נשמר במכשיר בלבד)<input aria-label="ציון הקורס" type="number" min={0} max={100} step="0.1" value={grade} onChange={e=>setGrade(e.target.value)}/></label>{(['completed','exempt-credit'].includes(status)||credits!=='')&&<label className="planner-field">נק״ז למופע (ריק = קטלוג)<input aria-label="נקודות זכות מוכרות" type="number" min={0} max={100} step="0.5" value={credits} onChange={e=>setCredits(e.target.value)}/></label>}</div>}
 {exemption(preview)&&<p className="planner-small-note"><ShieldCheck size={14}/>פטור מקורס מזוהה מוכר למקצוע ולקדם שלו. {status==='exempt-zero'?'ללא ניקוד לתואר.':'נק״ז לפי הקטלוג או הניקוד שאושר לכם.'} אינו מוותר על תנאים אחרים בקטלוג.</p>}
 <div className="selected-destination" data-value={location}><div><small>הוספה אל</small><strong>{locationLabel(state,location)}</strong>{state.semesters.find(s=>s.id===location)?.active===false&&<span>אפשרות להשוואה · לא תופעל אוטומטית</span>}</div><button type="button" onClick={()=>setChoosing(v=>!v)} aria-expanded={choosing}>שינוי יעד</button></div>
 {choosing&&<PlannerDestinationPicker state={state} index={index} status={status} value={location} onChange={id=>{setLocation(id);setError('');}} onCreate={semester=>store.send({type:'semester',semester})} label="סמסטר להוספת הקורס"/>}
 {note&&<p role="status" className="planner-small-note">{note}</p>}
 {rule&&<label className="planner-field">כמות מופעים מוכרים<input aria-label="כמות מופעים מוכרים" type="number" min={1} max={rule.maxCountedOccurrences} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}
 {existing.length>0&&<details className="planner-requirement"><summary>כבר קיימות {existing.length} רשומות לקורס</summary>{existing.map(e=><button className="planner-inline-button" key={e.id} onClick={()=>{onEdit(id,e.id);}}>{locationLabel(state,e.location)} · עריכת הרשומה</button>)}<p>הוספה יוצרת רשומה נפרדת; כפילות באותו סמסטר או ברשימת רצויים תיבדק לפני שמירה.</p></details>}</>}
 <details className="planner-course-prerequisites visual-prerequisites" open={entry!==undefined}><summary className={`planner-eligibility-detail ${eligibility.status}`}><EligibilityIcon size={16}/>{eligibilityLabel(eligibility)}</summary>{course&&<PlannerPrerequisites course={course} entry={preview} state={state} index={index} onTree={id=>{onClose();onTree(id);}} onInspect={setInspected}/>}<p className="planner-small-note">{eligibility.message}</p>{course?.rawRequirements&&course.requirementsStatus==='unparsed'&&<p>{course.rawRequirements}</p>}</details>
 <div className="course-official-source">{source&&<a href={source} target="_blank" rel="noopener noreferrer">המקור הרשמי בטכניון<ExternalLink size={13}/></a>}<details><summary>מגבלות המידע</summary><p>תיאור הקורס והיצע מעודכן אינם כלולים במאגר הנוכחי. התכנון והתחזיות אינם אישור רישום רשמי.</p></details></div>
 {store.error&&<p role="alert" className="planner-warning">{store.error}</p>}{error&&<p role="alert" className="cheesefork-error">{error}</p>}
 </ImportDialog>{inspected&&<PlannerCourseDialog courseId={inspected} index={index} store={store} destination={destination} onEdit={onEdit} onTree={onTree} onClose={()=>setInspected(null)} onAdded={onAdded}/>}</>;
}
