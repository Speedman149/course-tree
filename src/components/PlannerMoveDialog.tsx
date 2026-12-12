import {useAcademicTaskCommit} from '../lib/use-academic-task';
import {useState} from 'react';
import {ArrowLeftRight} from 'lucide-react';
import ImportDialog from './ImportDialog';
import PlannerDestinationPicker from './PlannerDestinationPicker';
import type {AcademicEntry,AcademicState} from '../lib/academic';
import type {AcademicStore} from '../lib/use-academic';
import type {CourseIndex} from '../lib/graph';
import {moveSelection} from '../lib/planner-presentation';
export default function PlannerMoveDialog({entries,state,index,send,onClose,onMoved,isReviewPending,reviewPending}:{isReviewPending:()=>boolean;reviewPending:boolean;entries:AcademicEntry[];state:AcademicState;index:CourseIndex;send:AcademicStore['send'];onClose:()=>void;onMoved:()=>void}){
 const [destination,setDestination]=useState(entries[0]?.location??'unassigned'),[error,setError]=useState('');
 const finish=useAcademicTaskCommit(state,reviewPending,isReviewPending,()=>{onMoved();onClose();});
 return <ImportDialog className="visual-course-dialog" title={entries.length===1?'העברת קורס':'העברת קורסים'} icon={<ArrowLeftRight size={20}/>} onClose={onClose} footer={<div className="cheesefork-footer-actions"><button data-dialog-close onClick={onClose}>ביטול</button><button className="cheesefork-primary" onClick={()=>{try{const live=entries.filter(e=>state.entries.some(row=>row.id===e.id&&!row.archived));if(live.length!==entries.length)throw Error('התכנון השתנה. בחרו את הרשומות מחדש.');if(send({type:'replace',state:moveSelection(state,new Set(live.map(e=>e.id)),destination)})){finish();}else setError('לא ניתן לשמור את ההעברה.');}catch(e){setError((e as Error).message);}}}>אישור העברה</button></div>}><p>{entries.length} קורסים · המצבים, הציונים והניקוד יישמרו</p><PlannerDestinationPicker state={state} index={index} statuses={entries.map(e=>e.status)} value={destination} onChange={setDestination} onCreate={semester=>send({type:'semester',semester})} label="מיקום הקורס" action="העבר לכאן"/>{error&&<p role="alert" className="planner-warning">{error}</p>}</ImportDialog>;
}
