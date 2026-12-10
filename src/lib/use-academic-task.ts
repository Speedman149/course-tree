import {useEffect,useRef,useState} from 'react';
import type {AcademicState} from './academic';
/** Conflict review is a child task. Cancel returns to the unchanged draft;
 * successful confirmation completes its parent exactly once. */
export function useAcademicTaskCommit(state:AcademicState,reviewPending:boolean,isReviewPending:()=>boolean,onCommitted:()=>void){
 const [before,setBefore]=useState<AcademicState|null>(null),finish=useRef(onCommitted);finish.current=onCommitted;
 useEffect(()=>{if(!before||reviewPending||isReviewPending())return;setBefore(null);if(state!==before)finish.current();},[before,state,reviewPending,isReviewPending]);
 return ()=>{if(isReviewPending())setBefore(state);else finish.current();};
}
