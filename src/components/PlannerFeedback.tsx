import {X} from 'lucide-react';
import type {AcademicStore} from '../lib/use-academic';
const routine=new Set(['הפעולה בוטלה.','הרשומה נשמרה. אפשר לבטל את הפעולה.','הקורס נשמר. אפשר לבטל את הפעולה.','הקורס הועבר. אפשר לבטל את הפעולה.','הרשומות הוסרו. אפשר לבטל את הפעולה.','הקורסים סומנו כהושלמו. אפשר לבטל את הפעולה.','הקורסים הועברו לרשימת רצויים.','הקורסים עודכנו כהשלמות. אפשר לבטל את הפעולה.','הסמסטר רוקן. אפשר לבטל את הפעולה.','הקורסים הועברו ליעד שבחרתם. אפשר לבטל את הפעולה.']);
/** Routine successes are visible in the board. Keep errors and significant import/recovery results. */
export default function PlannerFeedback({message,onDismiss}:{message:string;store:AcademicStore;onDismiss:()=>void;onUndo:()=>void}){return message&&!routine.has(message)?<div className="planner-notice task-feedback" role="status"><span>{message}</span><button aria-label="סגירת הודעה" onClick={onDismiss}><X size={16}/></button></div>:null;}
