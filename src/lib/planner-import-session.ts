import {prepareAcademicMutation} from './academic-conflicts';
import type {CourseIndex} from './graph';
import {ACADEMIC_KEY,decodeAcademic,emptyAcademic,migrateMarks,type AcademicState} from './academic';
import {recordAcademicChange} from './academic-history';
import {materializeShareImport,type PreparedShareImport} from './planner-import';
export interface RecipientSnapshot {raw:string|null;state:AcademicState;originalState:AcademicState;catalogId:string}
/** Reads only: preview/configuration never initializes or migrates saved records. */
export function readImportRecipient():RecipientSnapshot {
 const raw=localStorage.getItem(ACADEMIC_KEY);let catalogId='';try{catalogId=JSON.parse(localStorage.getItem('course-tree.progress')??'{}').progress?.catalogId??'';}catch{/* Optional catalog identity only. */}
 const originalState=raw?decodeAcademic(raw):{...emptyAcademic(),semesters:[],currentSemester:null};
 return {raw,originalState,state:migrateMarks(originalState,localStorage.getItem('course-tree.progress')),catalogId};
}
export function commitPreviewImport(snapshot:RecipientSnapshot,prepared:PreparedShareImport,index:CourseIndex=new Map()){
 if(localStorage.getItem(ACADEMIC_KEY)!==snapshot.raw)throw Error('התכנון השתנה. בדקו את הסיכום המעודכן ואשרו שוב.');
 const candidate=materializeShareImport(snapshot.state,prepared),checked=prepareAcademicMutation(snapshot.state,candidate,index);if(checked.conflicts.length)throw Error('נדרשת בדיקת קורסים כפולים לפני השמירה');const next=checked.state;if(next===snapshot.state)return false;
 // Persist first. A storage failure leaves both the academic state and Undo untouched.
 localStorage.setItem(ACADEMIC_KEY,JSON.stringify(next));recordAcademicChange(snapshot.originalState,next,'share');return true;
}
