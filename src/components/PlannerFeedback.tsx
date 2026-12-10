import {RotateCcw,X} from 'lucide-react';
import type {AcademicStore} from '../lib/use-academic';
export default function PlannerFeedback({message,store,onDismiss,onUndo}:{message:string;store:AcademicStore;onDismiss:()=>void;onUndo:()=>void}){return message?<div className="planner-notice task-feedback" role="status"><span>{message}</span>{store.canUndo&&<button onClick={onUndo}><RotateCcw size={15}/>{store.latestUndoKind==='share'?'ביטול ההעתקה':'בטל שינוי'}</button>}<button aria-label="סגירת הודעה" onClick={onDismiss}><X size={16}/></button></div>:null;}
