import {useState} from 'react';
import {Trash2} from 'lucide-react';
import ImportDialog from './ImportDialog';
import type {AcademicStore} from '../lib/use-academic';
export default function PlannerReset({store,onClose}:{store:AcademicStore;onClose:()=>void}){
 const [mode,setMode]=useState<'future'|'all'>('future'),[confirmed,setConfirmed]=useState(false),[error,setError]=useState('');
 return <ImportDialog icon={<Trash2 size={21}/>} closeLabel="סגירת האיפוס" title="איפוס תכנון התואר" onClose={onClose} footer={<div className="cheesefork-footer-actions"><button data-dialog-close onClick={onClose}>ביטול</button><button className="planner-danger-button" disabled={!confirmed||store.blocked!==null} onClick={()=>{if(store.send({type:mode==='all'?'reset':'clear-future'}))onClose();else setError('לא ניתן לבצע איפוס. המקור השמור לא שונה.');}}><Trash2 size={15}/>{mode==='all'?'אישור איפוס מלא':'אישור ניקוי עתידי'}</button></div>}>
 <label className="planner-reset-option"><input type="radio" name="planner-reset" checked={mode==='future'} onChange={()=>{setMode('future');setConfirmed(false);}}/><span><strong>ניקוי תכנון עתידי בלבד</strong><small>יוסרו רשומות במצב מתוכנן מכל הסמסטרים והאפשרויות ומרשימת ללא סמסטר. השלמות, לימודים נוכחיים, ניסיונות, פטורים ורצויים יישמרו.</small></span></label>
 <label className="planner-reset-option"><input type="radio" name="planner-reset" checked={mode==='all'} onChange={()=>{setMode('all');setConfirmed(false);}}/><span><strong>התחלה מאפס — כל התכנון וההתקדמות האקדמית</strong><small>יוסרו כל הסמסטרים והאפשרויות, הקורסים, הציונים המקומיים, הייבוא האקדמי, הפטורים והרצויים. המצבים האקדמיים בעץ יתעדכנו בהתאם.</small></span></label>
 <p>סימונים אישיים בעץ, קורסי התחלה, ענפים, תצוגת המפה, פקולטה, קטלוג וערכת הנושא יישמרו.</p><p className="planner-small-note">אפשר להוריד גיבוי אישי דרך שיתוף וגיבוי. ניתן לבטל את האיפוס בזיכרון עד לרענון או לעדכון מחלון אחר.</p>
 <label className="planner-check"><input aria-label="אישור קריאת פרטי האיפוס" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>קראתי והבנתי מה יוסר</label>{error&&<p role="alert">{error}</p>}
 </ImportDialog>;
}
