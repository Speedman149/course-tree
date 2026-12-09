import type {DegreeCatalog} from '../types';
import {getCatalogRoles,type CatalogRole} from './filters';
import {resolveCourseId,type CourseIndex} from './graph';
const catalogLookups=new WeakMap<CourseIndex,WeakMap<DegreeCatalog,{explicit:Map<string,CatalogRole[]>;roles:Map<string,CatalogRole[]>}>>();
/** Normalize explicit membership once per immutable catalog/dataset, including historical IDs.
 * Membership is evidence even when additional recognition conditions remain unresolved. */
export function academicCatalogRoles(courseId:string,catalog:DegreeCatalog|null,index:CourseIndex):CatalogRole[]{
 if(!catalog||catalog.coverage.status==='inventory-only')return [];
 let catalogs=catalogLookups.get(index);if(!catalogs){catalogs=new WeakMap();catalogLookups.set(index,catalogs);}
 let cached=catalogs.get(catalog);
 if(!cached){const explicit=new Map<string,CatalogRole[]>();for(const group of catalog.electiveGroups)for(const raw of group.courseIds){const id=resolveCourseId(raw,index)??raw,list=explicit.get(id)??[];if(!list.some(r=>r.id===group.id))list.push({id:group.id,label:group.name,conditional:group.conditions.length>0,description:group.conditions.join(' · ')});explicit.set(id,list);}cached={explicit,roles:new Map()};catalogs.set(catalog,cached);}
 const id=resolveCourseId(courseId,index)??courseId,found=cached.roles.get(id);if(found)return found;
 const roles=getCatalogRoles(id,catalog,index);for(const role of cached.explicit.get(id)??[])if(!roles.some(r=>r.id===role.id))roles.push(role);
 cached.roles.set(id,roles);return roles;
}
