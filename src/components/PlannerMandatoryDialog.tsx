import {useMemo,useState} from 'react';
import {Inbox,Plus} from 'lucide-react';
import type {DegreeCatalog} from '../types';
import type {CourseIndex} from '../lib/graph';
import type {AcademicStore} from '../lib/use-academic';
import {newId} from '../lib/academic';
import {mandatoryAddition} from '../lib/mandatory-addition';
import ImportDialog from './ImportDialog';
export default function PlannerMandatoryDialog({store,catalog,index,onClose,onAdded,onFilters}:{store:AcademicStore;catalog:DegreeCatalog|null;index:CourseIndex;onClose:()=>void;onAdded:()=>void;onFilters:()=>void}){
 const preview=useMemo(()=>mandatoryAddition(store.state,catalog,index),[store.state,catalog,index]),[error,setError]=useState('');
 const add=()=>{const current=store.getState(),fresh=mandatoryAddition(current,catalog,index);if(!fresh.ids.length){setError(fresh.reason);return;}if(store.send({type:'replace',state:{...current,entries:[...current.entries,...fresh.ids.map(courseId=>({id:newId(),courseId,status:'planned' as const,location:'unassigned',quantity:1}))]}})&&!store.isReviewPending())onAdded();};
 return <ImportDialog title="הוספת קורסי חובה שעדיין אינם ברשומות" icon={<Inbox size={21}/>} closeLabel="סגירת הוספת קורסי חובה" onClose={onClose} footer={<div className="cheesefork-footer-actions"><button data-dialog-close onClick={onClose}>ביטול</button>{preview.ids.length>0?<button className="cheesefork-primary" onClick={add}><Plus size={16}/>הוספת {preview.ids.length} קורסים ללא סמסטר</button>:!catalog&&<button className="cheesefork-primary" onClick={onFilters}>בחירת תואר וקטלוג</button>}</div>}>
 <p>קורסי חובה מפורשים מ{catalog?`${catalog.officialName} · ${catalog.catalogYear}`:'הקטלוג הנבחר'} יתווספו כמתוכננים לרשימת ״ללא סמסטר״. הרשימה תיפתח אחרי ההוספה.</p>
 {preview.partial&&<p className="planner-warning">רשימת החובה חלקית. חלופות, קבוצות מותנות וקורסים שאינם מזוהים לא יתווספו באופן משוער.</p>}
 {preview.ids.length>0?<><p>{preview.ids.length} קורסים להוספה. קורס שכבר מתועד בכל מצב או רשימה לא נוסף שוב.</p><ul className="mandatory-preview-courses">{preview.ids.map(id=><li key={id}><bdi>{id}</bdi> {index.get(id)?.name??id}</li>)}</ul></>:<p role="status">{preview.reason}</p>}
 {(error||store.error)&&<p role="alert" className="planner-warning">{error||store.error}</p>}
 </ImportDialog>;
}
