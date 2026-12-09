import type {AcademicState} from './academic';
export type AcademicChangeKind='edit'|'share';
interface Frame {before:AcademicState;after:AcademicState;persistedAfter:AcademicState;kind:AcademicChangeKind}
let frames:Frame[]=[],notice='';
const same=(a:AcademicState,b:AcademicState)=>a===b||JSON.stringify(a)===JSON.stringify(b);
export function clearAcademicHistory(){frames=[];notice='';}
export function alignAcademicHistory(persisted:AcademicState,restored:AcademicState){const last=frames.at(-1);if(last){if(same(last.after,persisted)||same(last.persistedAfter,persisted))last.after=restored;else clearAcademicHistory();}}
export function recordAcademicChange(before:AcademicState,after:AcademicState,kind:AcademicChangeKind='edit'){
 const last=frames.at(-1);if(last&&!same(last.after,before))clearAcademicHistory();frames=[...frames.slice(-19),{before,after,persistedAfter:after,kind}];
 if(kind==='share')notice='התוכנית הועתקה. אפשר לבטל את כל ההעתקה בפעולה אחת.';
}
export function academicHistorySize(){return frames.length;}
export function latestAcademicChange(){return frames.at(-1)?.kind;}
export function popAcademicHistory(current:AcademicState){const last=frames.at(-1);if(!last||!same(last.after,current)){clearAcademicHistory();return undefined;}frames.pop();return last.before;}
export function academicImportNotice(){return notice;}
export function clearAcademicImportNotice(){notice='';}
