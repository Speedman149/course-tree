import type {AcademicEntry, AcademicState, AcademicStatus, Semester} from './academic';
import {compatibleLocation, semesterPeriod} from './academic';
import type {EligibilityResult} from './planner-engine';
/** Presentation grouping never changes the academically active arrangement. */
export function semesterGroups(semesters: readonly Semester[]): Semester[][] {
 const groups=new Map<number,Semester[]>();
 for(const s of semesters){const key=semesterPeriod(s),group=groups.get(key)??[];group.push(s);groups.set(key,group);}
 return [...groups.values()];
}
export function eligibleDestinations(state:AcademicState,statuses:readonly AcademicStatus[]) {
 return [...state.semesters.map(s=>s.id),'wishlist','exemptions','unassigned'].filter(id=>statuses.every(status=>compatibleLocation(status,id,state.semesters)));
}
export function eligibilityLabel(result:EligibilityResult) {
 return {confirmed:'דרישות הקדם מתקיימות',projected:'תלוי בהשלמת קורסים מתוכננים',missing:'חסר קדם מוקדם או מקצוע צמוד',unknown:'מידע חלקי על דרישות הקדם'}[result.status];
}
/** Bulk edits use the existing replace, validation, conflict review and undo transaction. */
export function moveSelection(state:AcademicState,ids:ReadonlySet<string>,location:string):AcademicState {
 const selected=state.entries.filter(e=>!e.archived&&ids.has(e.id));
 if(!selected.length||!selected.every(e=>compatibleLocation(e.status,location,state.semesters)))throw Error('יעד לא מתאים לרשומות שנבחרו');
 return {...state,entries:state.entries.map(e=>ids.has(e.id)&&!e.archived?{...e,location}:e)};
}
export const hasAcademicHistory=(entry:AcademicEntry)=>entry.grade!==undefined||['completed','failed','in-progress','exempt-credit','exempt-zero'].includes(entry.status);

export function completeSelection(state:AcademicState,ids:ReadonlySet<string>):AcademicState {
 const selected=state.entries.filter(e=>!e.archived&&ids.has(e.id));
 if(!selected.length||selected.some(e=>!['planned','in-progress'].includes(e.status)||!compatibleLocation('completed',e.location,state.semesters)))throw Error('ניתן להשלים רק קורסים מתוכננים או בלימוד במיקום מתאים');
 return {...state,entries:state.entries.map(e=>!e.archived&&ids.has(e.id)?{...e,status:'completed' as const}:e)};
}
