import {createContext,useContext} from 'react';
import {useMobileLayout} from '../lib/use-mobile-layout';
import {RotateCcw} from 'lucide-react';
export const AcademicUndoContext=createContext<{undo:()=>void;canUndo:boolean}|null>(null);
/** A stable, quiet action for browsing tasks that cover the workspace header. */
export default function TaskUndo(){const store=useContext(AcademicUndoContext),mobile=useMobileLayout();return store&&mobile?<button type="button" className="task-undo" aria-label="ביטול פעולה" title="ביטול פעולה" disabled={!store.canUndo} onClick={event=>{const button=event.currentTarget,header=button.parentElement;store.undo();requestAnimationFrame(()=>{if(header?.isConnected&&(document.activeElement===document.body||document.activeElement===button)&&!header.closest('[inert]'))header.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true});});}}><RotateCcw size={18}/></button>:null;}
