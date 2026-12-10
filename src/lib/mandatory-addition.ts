import type {DegreeCatalog} from '../types';
import {mandatoryCourses} from './mandatory-courses';
import {resolveCourseId,type CourseIndex} from './graph';
import type {AcademicState} from './academic';
/** Catalogue evidence only; never infer every member of an alternative/conditional pool. */
export function mandatoryAddition(state:AcademicState,catalog:DegreeCatalog|null,index:CourseIndex){
 if(!catalog)return {ids:[],partial:false,reason:'בחרו תואר וקטלוג כדי להציג קורסי חובה מפורשים.'};
 if(catalog.coverage.status==='inventory-only')return {ids:[],partial:true,reason:'התואר מתועד בלבד; אין במאגר רשימת חובה מאומתת להוספה.'};
 const required=mandatoryCourses(catalog,index),existing=new Set(state.entries.filter(e=>!e.archived).map(e=>resolveCourseId(e.courseId,index)??e.courseId));
 const ids=required.ids.filter(id=>!existing.has(id));
 return {ids,partial:required.partial||required.missing.length>0,reason:ids.length?'':required.ids.length?'כל קורסי החובה המזוהים כבר מופיעים ברשומות, בסמסטרים או ברשימות.':'אין בקטלוג הנבחר קורסי חובה מפורשים שניתן לזהות במאגר.'};
}
