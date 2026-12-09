import {Check,Minus,Plus,SkipForward} from 'lucide-react';
export default function ImportChangeSummary({added,removed,skipped=0,preserved,addedLabel='להוספה',skippedLabel='ידולגו'}:{added:number;removed?:number;skipped?:number;preserved?:number;addedLabel?:string;skippedLabel?:string}){
 return <div className="import-change-summary" aria-label="השינויים לאחר אישור"><div><Plus size={17}/><strong>{added}</strong><span>{addedLabel}</span></div>{preserved!==undefined&&<div><Check size={17}/><strong>{preserved}</strong><span>לשמירה ללא שינוי</span></div>}<div><SkipForward size={17}/><strong>{skipped}</strong><span>{skippedLabel}</span></div>{removed!==undefined&&<div className={removed?'has-removals':''}><Minus size={17}/><strong>{removed}</strong><span>מתוכננים להסרה</span></div>}</div>;
}
