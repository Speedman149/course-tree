import type {CourseDataset,CatalogDataset,Course} from '../types';
import {readDatasetJSON,validateCourseDataset,validateCatalogDataset} from './data-validation';
import {buildCourseIndex} from './graph';
let coursesRequest:Promise<CourseDataset>|undefined,catalogsRequest:Promise<CatalogDataset>|undefined;
/** One validated dataset per session, reused when moving between preview and application.
 * An unmounted consumer cannot abort another consumer's request. Failed requests can retry. */
export function loadCourses(){return coursesRequest??=fetch(`${import.meta.env.BASE_URL}data/courses.json`).then(readDatasetJSON).then(validateCourseDataset).catch(error=>{coursesRequest=undefined;throw error;});}
export function loadCatalogs(){return catalogsRequest??=fetch(`${import.meta.env.BASE_URL}data/catalogs.json`).then(readDatasetJSON).then(validateCatalogDataset).catch(error=>{catalogsRequest=undefined;throw error;});}
const snapshots=new WeakMap<CourseDataset,WeakMap<CatalogDataset,ReturnType<typeof combine>>>();
function combine(dataset:CourseDataset,catalogs?:CatalogDataset|null){const ids=new Set(dataset.courses.map(c=>c.id)),courses:Course[]=[...dataset.courses,...(catalogs?.referencedCourses??[]).filter(c=>!ids.has(c.id))];return {courses,index:buildCourseIndex(courses)};}
export function courseSnapshot(dataset:CourseDataset,catalogs?:CatalogDataset|null){if(!catalogs)return combine(dataset);let byCatalog=snapshots.get(dataset);if(!byCatalog){byCatalog=new WeakMap();snapshots.set(dataset,byCatalog);}let snapshot=byCatalog.get(catalogs);if(!snapshot){snapshot=combine(dataset,catalogs);byCatalog.set(catalogs,snapshot);}return snapshot;}
