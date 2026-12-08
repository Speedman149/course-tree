import {compactShareHash,decodeCompactShare} from './planner-share-codec';
import {publicShare,decodePublicPlan,validateShareSections,PUBLIC_SHARE_RECORD_LIMIT,type ShareSelection,type ShareSections} from './planner-public';
import {defaultImportOptions,prepareShareImport,materializeShareImport} from './planner-import';
import {decodeAcademic,scheduled,normalizeSemesters,samePeriod,newId,type AcademicEntry,type AcademicState} from './academic';
import type {DegreeCatalog} from '../types';
import {resolveCourseId,type CourseIndex} from './graph';
export type SharedProgram=Pick<DegreeCatalog,'officialName'|'degreeType'|'catalogYear'|'track'|'facultyIds'>;
export interface PlanEnvelope {format:'branchquest-plan';version:1|2;kind:'share'|'backup';catalogId:string;program?:SharedProgram;plan:AcademicState;sections?:ShareSections}
export function planEnvelope(state:AcademicState,catalogId:string,kind:'share'|'backup',catalog?:DegreeCatalog|null,selection:ShareSelection={},index?:CourseIndex):PlanEnvelope {
 const envelope:PlanEnvelope=kind==='share'?publicShare(state,catalogId,selection,index):{format:'branchquest-plan',version:1,kind,catalogId,plan:decodeAcademic(JSON.stringify(state))};
 return {...envelope,...(catalog?{program:{officialName:catalog.officialName,degreeType:catalog.degreeType,catalogYear:catalog.catalogYear,facultyIds:catalog.facultyIds,...(catalog.track?{track:catalog.track}:{})}}:{})};
}
export function parsePlan(raw:string):PlanEnvelope {
 if(raw.length>1_000_000)throw Error('קובץ התכנון גדול מדי');const v=JSON.parse(raw);
 if(!v||v.format!=='branchquest-plan'||![1,2].includes(v.version)||!['share','backup'].includes(v.kind)||v.kind==='backup'&&v.version!==1||typeof v.catalogId!=='string'||v.catalogId.length>250)throw Error('קובץ תכנון לא נתמך');
 const plan=v.kind==='share'&&v.version===2?decodePublicPlan(v.plan):decodeAcademic(JSON.stringify(v.plan)),sections=v.kind==='share'&&v.version===2?validateShareSections(v.sections):undefined;
 if(plan.entries.length+(sections?.wishlist?.length??0)+(sections?.exemptions?.length??0)>PUBLIC_SHARE_RECORD_LIMIT)throw Error('יותר מדי קורסים בשיתוף');
 if(v.kind==='share'&&plan.entries.some(e=>e.status!=='planned'||!scheduled(e)||e.grade!==undefined||e.credits!==undefined||e.waivesPrerequisites!==undefined||e.groupId!==undefined||e.sourceSemester!==undefined||e.attemptSemester!==undefined||e.archived!==undefined))throw Error('קישור שיתוף כולל מידע מעבר לתכנון עתידי');
 let program:SharedProgram|undefined;
 if(v.program!==undefined){const p=v.program;if(!p||typeof p!=='object'||['officialName','degreeType','catalogYear'].some(k=>typeof p[k]!=='string'||p[k].length>300||/[\u0000-\u001f]/.test(p[k]))||(p.track!==undefined&&(typeof p.track!=='string'||p.track.length>300||/[\u0000-\u001f]/.test(p.track)))||!Array.isArray(p.facultyIds)||p.facultyIds.length>20||p.facultyIds.some((id:unknown)=>typeof id!=='string'||!/^[-\w]{1,80}$/.test(id)))throw Error('פרטי תוכנית לא תקינים');program={officialName:p.officialName,degreeType:p.degreeType,catalogYear:p.catalogYear,facultyIds:p.facultyIds,...(p.track?{track:p.track}:{})};}
 return {format:v.format,version:v.version,kind:v.kind,catalogId:v.catalogId,plan,...(program?{program}:{}),...(sections?{sections}:{})};
}
/** Bounded plain UTF-8 payload. No remote service, source identifiers or automatic import. */
export function sharedPlanURL(envelope:PlanEnvelope,origin:string):string {
 if(envelope.kind!=='share')throw Error('רק תכנון עתידי ניתן לשיתוף בקישור');
 return `${origin}/planner/preview${compactShareHash(parsePlan(JSON.stringify(envelope)))}`;
}
export function planFromHash(hash:string):PlanEnvelope|null {
 if(hash.startsWith('#v='))return decodeCompactShare(hash);
 if(!hash.startsWith('#plan='))return null;const encoded=hash.slice(6);if(encoded.length>6000||!/^[\w-]+$/.test(encoded))throw Error('קישור תכנון פגום או גדול מדי');
 const binary=atob(encoded.replace(/-/g,'+').replace(/_/g,'/')),raw=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
 const envelope=parsePlan(raw);if(envelope.kind!=='share')throw Error('גיבוי אישי אינו נתמך בקישור שיתוף');return envelope;
}
/** Adopt future arrangement while preserving the recipient's completions and attempts.
 * Import is additive by default. Replacement only removes explicitly planned records. */
export function mergePlan(state:AcademicState,incoming:PlanEnvelope,replaceFuture=false,index?:CourseIndex):AcademicState {
 if(incoming.kind==='share'){const options=defaultImportOptions(incoming);if(replaceFuture)options.scope='all';return materializeShareImport(state,prepareShareImport(state,incoming,options,index));}
 const entries=replaceFuture?state.entries.filter(e=>e.archived||e.status!=='planned'||e.location==='wishlist'): [...state.entries],semesters=[...normalizeSemesters(state.semesters,state.currentSemester).map(s=>({...s}))],mapping=new Map<string,string>();
 // Match option position within a period, never collapse two incoming alternatives into one.
 const used=new Set<string>();
 for(const s of normalizeSemesters(incoming.plan.semesters,incoming.plan.currentSemester)){
  const same=semesters.find(t=>!used.has(t.id)&&samePeriod(t,s)&&((t.alternative??1)===(s.alternative??1))&&(t.name??'')===(s.name??''));
  const id=same?.id??newId();mapping.set(s.id,id);used.add(id);if(!same)semesters.push({...s,id,active:false});
 }
 // A shared arrangement defines which of its alternatives is active, while records remain a copy.
 for(const source of incoming.plan.semesters.filter(s=>s.active!==false)){const id=mapping.get(source.id),target=semesters.find(s=>s.id===id);const historicActive=semesters.find(s=>s.active&&target&&samePeriod(s,target)&&state.entries.some(e=>e.location===s.id&&e.status!=='planned'));if(target&&(!historicActive||historicActive.id===target.id))for(const s of semesters)if(samePeriod(s,target))s.active=s.id===id;}

 const termById=new Map(semesters.map(s=>[s.id,{year:s.year,season:s.season}]));
 const fingerprint=(e:AcademicEntry)=>JSON.stringify([resolveCourseId(e.courseId,index??new Map())??e.courseId,e.status,e.location,e.quantity,e.credits,e.grade,e.groupId,e.waivesPrerequisites,e.attemptSemester??e.sourceSemester??(!['exempt-credit','exempt-zero'].includes(e.status)?termById.get(e.location):undefined)]);
 const fingerprints=new Set(entries.map(fingerprint));
 for(const e of incoming.plan.entries){const entry={...e,id:newId(),location:mapping.get(e.location)??e.location},key=fingerprint(entry);if(!fingerprints.has(key)){entries.push(entry);fingerprints.add(key);}}
 return decodeAcademic(JSON.stringify({...state,semesters,entries,currentSemester:state.currentSemester??(incoming.plan.currentSemester?mapping.get(incoming.plan.currentSemester)??null:null)}));
}
export function downloadPlan(text:string,filename:string){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

/** Public fallback files use ephemeral position IDs, never the sender's saved IDs.
 * Compact JSON keeps the bounded arrangement + optional duplicate representation
 * of an assigned exemption inside the existing 1 MB file limit. Backups stay v1. */
export function serializeShareFile(envelope:PlanEnvelope):string {
 if(envelope.kind!=='share')throw Error('גיבוי אישי אינו קובץ שיתוף');
 const validated=parsePlan(JSON.stringify(envelope)),mapping=new Map(validated.plan.semesters.map((s,i)=>[s.id,'shared-s'+i]));
 const plan={version:2,semesters:validated.plan.semesters.map(s=>({...s,id:mapping.get(s.id)!})),currentSemester:validated.plan.currentSemester?(mapping.get(validated.plan.currentSemester)??null):null,entries:validated.plan.entries.map((e,i)=>({id:'shared-e'+i,courseId:e.courseId,status:'planned',location:mapping.get(e.location)!,quantity:e.quantity}))};
 const raw=JSON.stringify({...validated,version:2,plan});if(raw.length>1_000_000)throw Error('קובץ השיתוף גדול מדי. בחרו פחות סמסטרים או רשימות.');return raw;
}
