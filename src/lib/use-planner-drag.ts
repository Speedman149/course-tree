import {compatibleLocation,type AcademicEntry,type AcademicState} from './academic';
export interface DropTarget {location:string;before?:string}
export function edgeScroll(value:number,start:number,end:number,threshold=42){return value<start+threshold?-1:value>end-threshold?1:0;}
export function validPlannerDrop(entry:AcademicEntry,location:string,state:AcademicState){
 return !(location==='wishlist'&&entry.grade!==undefined)&&compatibleLocation(entry.status,location,state.semesters);
}
