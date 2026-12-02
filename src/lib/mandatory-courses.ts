import type {CurriculumRequirement,DegreeCatalog} from '../types';
import {resolveCourseId,type CourseIndex} from './graph';
/** Explicit course requirements only. Alternative/conditional pools never expand wholesale. */
export function mandatoryCourses(catalog:DegreeCatalog,index:CourseIndex){
 const ids=new Set<string>(),ambiguous=new Set<string>();
 const canonical=(id:string)=>resolveCourseId(id,index)??id;
 const explicit=(r:CurriculumRequirement):string[]=>{
  switch(r.type){
   case 'course':return [r.courseId];
   case 'all':return r.items.flatMap(explicit);
   case 'group':{const group=catalog.electiveGroups.find(g=>g.id===r.groupId);return group&&group.conditions.length===0?(group.role==='mandatory'?group.courseIds:group.requiredCourseIds??[]):[];}
   default:return [];
  }
 };
 const excluded=(r:CurriculumRequirement)=>{
  if(r.type==='any'||r.type==='choose'){r.items.flatMap(allIds).forEach(id=>ambiguous.add(canonical(id)));}
  else if(r.type==='condition'){if(r.requirement)allIds(r.requirement).forEach(id=>ambiguous.add(canonical(id)));}
  else if(r.type==='substitution'){[...r.originalCourseIds,...r.replacementCourseIds].forEach(id=>ambiguous.add(canonical(id)));}
  else if(r.type==='all')r.items.forEach(excluded);
 };
 function allIds(r:CurriculumRequirement):string[]{if(r.type==='course')return [r.courseId];if(r.type==='all'||r.type==='any'||r.type==='choose')return r.items.flatMap(allIds);if(r.type==='group')return catalog.electiveGroups.find(g=>g.id===r.groupId)?.courseIds??[];if(r.type==='condition')return r.requirement?allIds(r.requirement):[];return [...r.originalCourseIds,...r.replacementCourseIds];}
 const unconditional=(catalog.requirementRules??[]).flatMap(explicit);
 for(const r of catalog.requirementRules??[])excluded(r);
 for(const group of catalog.electiveGroups){if(group.role==='mandatory-choice')group.courseIds.forEach(id=>ambiguous.add(canonical(id)));if(group.role==='mandatory'&&!group.conditions.length)group.courseIds.forEach(id=>ids.add(id));}
 for(const id of [...ids,...catalog.mandatoryCourseIds]){ids.delete(id);if(!ambiguous.has(canonical(id)))ids.add(id);}
 unconditional.forEach(id=>ids.add(id));
 // Nonmandatory group names and credit minima are never a source of inferred mandatory status.
 const matched=new Set<string>(),missing:string[]=[];
 if(catalog.coverage.status!=='inventory-only')for(const id of ids){const resolved=resolveCourseId(id,index);if(resolved)matched.add(resolved);else missing.push(id);}
 return {ids:[...matched],missing,partial:catalog.coverage.status!=='verified-listed'||catalog.coverage.mandatoryComplete!==true};
}
