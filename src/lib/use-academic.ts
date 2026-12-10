import type {CourseIndex} from './graph';
import {placementConflicts,prepareAcademicMutation,resolvePlacementConflicts,type PlacementConflict} from './academic-conflicts';
import {useCallback,useEffect,useRef,useState,useMemo} from 'react';
import {academicHistorySize,academicImportNotice,alignAcademicHistory,clearAcademicHistory,clearAcademicImportNotice,latestAcademicChange,popAcademicHistory,recordAcademicChange,type AcademicChangeKind} from './academic-history';
import {ACADEMIC_KEY,academicReducer,decodeAcademic,emptyAcademic,migrateMarks,type AcademicAction,type AcademicState} from './academic';
interface Session {stored?:string|null;state:AcademicState;blocked:string|null;error:string}
function restore():Session {
 try{const raw=localStorage.getItem(ACADEMIC_KEY),persisted=raw?decodeAcademic(raw):emptyAcademic(),state=migrateMarks(persisted,localStorage.getItem('course-tree.progress'));alignAcademicHistory(persisted,state);return {state,stored:raw,blocked:null,error:''};}
 catch{let raw:string|null=null;try{raw=localStorage.getItem(ACADEMIC_KEY);}catch{/* unavailable */}return {state:emptyAcademic(),blocked:raw,error:raw?'התכנון השמור אינו קריא. המקור נשמר; הורידו עותק לפני שחזור.':'האחסון בדפדפן אינו זמין. הורידו גיבוי לפני סגירה.'};}
}
interface PendingAcademicReview {previous:AcademicState;state:AcademicState;conflicts:PlacementConflict[];kind:AcademicChangeKind;importBefore?:AcademicState;existing:boolean}
const emptyIndex:CourseIndex=new Map();
/** Independent versioned academic state; existing tree and theme keys are never mutated. */
export function useAcademic(index:CourseIndex=emptyIndex){
 const [session,setSession]=useState(restore),signature=useRef<string|null>(session.stored??null),[importNotice,setImportNotice]=useState(academicImportNotice),[undoCount,setUndoCount]=useState(academicHistorySize),latest=useRef(session);latest.current=session;
 const persist=useCallback((value:Session)=>{
  if(value.blocked!==null)return value;
  try{const raw=JSON.stringify(value.state);if(raw!==signature.current){localStorage.setItem(ACADEMIC_KEY,raw);signature.current=raw;}return {...value,error:''};}
  catch{return {...value,error:'לא ניתן לשמור בדפדפן. השינויים זמינים כעת; הורידו גיבוי לפני סגירה.'};}
 },[]);
 const [pendingReview,setPendingReview]=useState<PendingAcademicReview|null>(null),pendingRef=useRef<PendingAcademicReview|null>(null),[placementNotice,setPlacementNotice]=useState('');
 const setReview=useCallback((review:PendingAcademicReview|null)=>{pendingRef.current=review;setPendingReview(review);},[]);
 const commit=useCallback((state:AcademicState,kind:AcademicChangeKind='edit',importBefore?:AcademicState,atomic=false)=>{
  const previous=latest.current;if(state===previous.state)return true;
  if(kind==='share'||atomic){try{const raw=JSON.stringify(state);localStorage.setItem(ACADEMIC_KEY,raw);signature.current=raw;}catch{setSession({...previous,error:'לא ניתן לשמור. התכנון הקיים נשמר; נסו שוב או הורידו גיבוי.'});return false;}}
  recordAcademicChange(kind==='share'&&importBefore?importBefore:previous.state,state,kind);if(kind==='share')setImportNotice(academicImportNotice());setUndoCount(academicHistorySize());const next=kind==='share'||atomic?{...previous,state,error:''}:persist({...previous,state});latest.current=next;setSession(next);return true;
 },[persist]);
 const isReviewPending=useCallback(()=>pendingRef.current!==null,[]);
 const send=useCallback((action:AcademicAction,kind:AcademicChangeKind='edit',importBefore?:AcademicState)=>{
  const previous=latest.current;if(previous.blocked!==null||pendingRef.current)return false;setPlacementNotice('');
  try{
   const candidate=academicReducer(previous.state,action);if(candidate===previous.state)return true;
   const result=prepareAcademicMutation(previous.state,candidate,index,false,action.type==='put'?'add':action.type==='replace'?'restore':'move');
   if(result.conflicts.length){setReview({previous:previous.state,state:result.state,conflicts:result.conflicts,kind,importBefore,existing:false});return true;}
   if(result.redundant&&((action.type==='move'&&action.location!=='wishlist')||(action.type==='put'&&action.entry.location!=='wishlist')))setPlacementNotice('הקורס כבר קיים בסמסטר. לא נוצר עותק נוסף.');
   return commit(result.state,kind,importBefore);
  }catch{setSession({...previous,error:'הפעולה חורגת ממגבלות התכנון או מכילה מידע לא תקין. לא בוצע שינוי.'});return false;}
 },[index,commit,setReview]);
 const cancelReview=useCallback(()=>{setReview(null);setPlacementNotice('הפעולה בוטלה. התכנון לא השתנה.');},[setReview]);
 const confirmReview=useCallback((choices:ReadonlyMap<string,string>)=>{
  const review=pendingRef.current;if(!review)return false;
  try{const raw=localStorage.getItem(ACADEMIC_KEY);if(review.previous!==latest.current.state||raw!==signature.current){setReview(null);if(raw!==signature.current){const refreshed=restore();signature.current=raw;latest.current=refreshed;setSession(refreshed);clearAcademicHistory();setUndoCount(0);}setPlacementNotice('התכנון השתנה. פתחו את הפעולה שוב ובדקו את הנתונים המעודכנים.');return false;}
   const resolved=resolvePlacementConflicts(review.previous,review.state,index,review.conflicts,choices),checked=prepareAcademicMutation(review.previous,resolved,index);
   if(checked.conflicts.length){setReview({...review,state:checked.state,conflicts:checked.conflicts});return false;}
   if(!commit(checked.state,review.kind,review.importBefore,true))return false;
   setReview(null);setPlacementNotice('ההתנגשויות נפתרו. הרשומות שהוחלפו נשמרו בהיסטוריה לשחזור; אפשר לבטל את הפעולה.');return true;
  }catch{setSession(previous=>({...previous,error:'לא ניתן לשמור את הבחירה. המידע השמור לא שונה.'}));return false;}
 },[index,commit,setReview]);
 const getState=useCallback(()=>latest.current.state,[]);
 // Once per catalog index, normalize only proven redundant wishes. Conflicting records remain reviewable.
 useEffect(()=>{if(!index.size||latest.current.blocked!==null||pendingRef.current)return;const before=latest.current.state,result=prepareAcademicMutation(before,before,index,false,'restore');if(result.state!==before&&!result.conflicts.length)commit(result.state);},[index,commit]);
 const existingConflicts=useMemo(()=>placementConflicts(session.state,index),[session.state,index]);
 const reviewConflicts=useCallback(()=>{const previous=latest.current.state,result=prepareAcademicMutation(previous,previous,index,true);if(result.conflicts.length)setReview({previous,state:result.state,conflicts:result.conflicts,kind:'edit',existing:true});},[index,setReview]);
 const undo=useCallback(()=>{setReview(null);const state=popAcademicHistory(latest.current.state);if(!state)return;setUndoCount(academicHistorySize());const next=persist({...latest.current,state});latest.current=next;setSession(next);},[persist,setReview]);
 useEffect(()=>{try{const academicRaw=localStorage.getItem(ACADEMIC_KEY);if(academicRaw&&JSON.parse(academicRaw).version===1&&localStorage.getItem('course-tree.academic.v1-backup')===null)localStorage.setItem('course-tree.academic.v1-backup',academicRaw);if(localStorage.getItem('course-tree.pre-planner.progress')===null){const raw=localStorage.getItem('course-tree.progress');if(raw)localStorage.setItem('course-tree.pre-planner.progress',raw);}}catch{/* Existing storage is never removed on backup failure. */}setSession(previous=>persist(previous));},[persist]);
 useEffect(()=>{const listener=(event:StorageEvent)=>{if(event.key!==ACADEMIC_KEY||event.newValue===null)return;try{const state=decodeAcademic(event.newValue);signature.current=event.newValue;setReview(null);clearAcademicHistory();setUndoCount(0);const next={state,blocked:null,error:''};latest.current=next;setSession(next);}catch{setSession(previous=>({...previous,error:'תכנון בחלון אחר אינו קריא; השינויים המקומיים נשמרו.'}));}};window.addEventListener('storage',listener);return()=>window.removeEventListener('storage',listener);},[setReview]);
 const recover=()=>{const next=persist({state:emptyAcademic(),blocked:null,error:''});latest.current=next;setSession(next);clearAcademicHistory();setUndoCount(0);};
 useEffect(()=>{clearAcademicImportNotice();},[]);
 return {state:session.state,getState,send,undo,pendingReview,cancelReview,confirmReview,existingConflicts,reviewConflicts,placementNotice,isReviewPending,canUndo:undoCount>0,latestUndoKind:latestAcademicChange(),importNotice,error:session.error,blocked:session.blocked,recover};
}
export type AcademicStore=ReturnType<typeof useAcademic>;
