import {useCallback,useEffect,useRef,useState} from 'react';
import {ACADEMIC_KEY,academicReducer,decodeAcademic,emptyAcademic,migrateMarks,type AcademicAction,type AcademicState} from './academic';
interface Session {state:AcademicState;blocked:string|null;error:string}
function restore():Session {
 try{const raw=localStorage.getItem(ACADEMIC_KEY);return {state:migrateMarks(raw?decodeAcademic(raw):emptyAcademic(),localStorage.getItem('course-tree.progress')),blocked:null,error:''};}
 catch{let raw:string|null=null;try{raw=localStorage.getItem(ACADEMIC_KEY);}catch{/* unavailable */}return {state:emptyAcademic(),blocked:raw,error:raw?'התכנון השמור אינו קריא. המקור נשמר; הורידו עותק לפני שחזור.':'האחסון בדפדפן אינו זמין. הורידו גיבוי לפני סגירה.'};}
}
/** Independent versioned academic state; existing tree and theme keys are never mutated. */
export function useAcademic(){
 const [session,setSession]=useState(restore),signature=useRef<string|null>(null),history=useRef<AcademicState[]>([]),[undoCount,setUndoCount]=useState(0),latest=useRef(session);latest.current=session;
 const persist=useCallback((value:Session)=>{
  if(value.blocked!==null)return value;
  try{const raw=JSON.stringify(value.state);if(raw!==signature.current){localStorage.setItem(ACADEMIC_KEY,raw);signature.current=raw;}return {...value,error:''};}
  catch{return {...value,error:'לא ניתן לשמור בדפדפן. השינויים זמינים כעת; הורידו גיבוי לפני סגירה.'};}
 },[]);
 const send=useCallback((action:AcademicAction)=>{
  const previous=latest.current;
  if(previous.blocked!==null)return false;
  try{const state=academicReducer(previous.state,action);if(state===previous.state)return true;if(action.type==='reset'){signature.current=null;try{localStorage.removeItem(ACADEMIC_KEY);localStorage.removeItem('course-tree.academic.v1-backup');}catch{/* Persist exposes unavailable storage. */}}history.current=[...history.current.slice(-19),previous.state];setUndoCount(history.current.length);const next=persist({...previous,state});latest.current=next;setSession(next);return true;}
  catch{setSession({...previous,error:'הפעולה חורגת ממגבלות התכנון או מכילה מידע לא תקין. לא בוצע שינוי.'});return false;}
 },[persist]);
 const undo=useCallback(()=>{const state=history.current.pop();if(!state)return;setUndoCount(history.current.length);const next=persist({...latest.current,state});latest.current=next;setSession(next);},[persist]);
 useEffect(()=>{try{const academicRaw=localStorage.getItem(ACADEMIC_KEY);if(academicRaw&&JSON.parse(academicRaw).version===1&&localStorage.getItem('course-tree.academic.v1-backup')===null)localStorage.setItem('course-tree.academic.v1-backup',academicRaw);if(localStorage.getItem('course-tree.pre-planner.progress')===null){const raw=localStorage.getItem('course-tree.progress');if(raw)localStorage.setItem('course-tree.pre-planner.progress',raw);}}catch{/* Existing storage is never removed on backup failure. */}setSession(previous=>persist(previous));},[persist]);
 useEffect(()=>{const listener=(event:StorageEvent)=>{if(event.key!==ACADEMIC_KEY||event.newValue===null)return;try{const state=decodeAcademic(event.newValue);signature.current=event.newValue;history.current=[];setUndoCount(0);const next={state,blocked:null,error:''};latest.current=next;setSession(next);}catch{setSession(previous=>({...previous,error:'תכנון בחלון אחר אינו קריא; השינויים המקומיים נשמרו.'}));}};window.addEventListener('storage',listener);return()=>window.removeEventListener('storage',listener);},[]);
 const recover=()=>{const next=persist({state:emptyAcademic(),blocked:null,error:''});latest.current=next;setSession(next);history.current=[];setUndoCount(0);};
 return {state:session.state,send,undo,canUndo:undoCount>0,error:session.error,blocked:session.blocked,recover};
}
export type AcademicStore=ReturnType<typeof useAcademic>;
