import {decodeAcademic,completed,scheduled,normalizeSemesters,samePeriod,newId,type AcademicState} from './academic';
import type {DegreeCatalog} from '../types';
import {resolveCourseId,type CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
export type SharedProgram=Pick<DegreeCatalog,'officialName'|'degreeType'|'catalogYear'|'track'|'facultyIds'>;
export interface PlanEnvelope {format:'branchquest-plan';version:1;kind:'share'|'backup';catalogId:string;program?:SharedProgram;plan:AcademicState}
export function planEnvelope(state:AcademicState,catalogId:string,kind:'share'|'backup',catalog?:DegreeCatalog|null):PlanEnvelope {
 const entries=kind==='backup'?state.entries:state.entries.filter(scheduled).map(e=>({id:e.id,courseId:e.courseId,status:'planned' as const,location:e.location,quantity:e.quantity}));
 const plan=decodeAcademic(JSON.stringify({...state,entries,legacyMigrated:true}));
 return {format:'branchquest-plan',version:1,kind,catalogId,plan,...(catalog?{program:{officialName:catalog.officialName,degreeType:catalog.degreeType,catalogYear:catalog.catalogYear,facultyIds:catalog.facultyIds,...(catalog.track?{track:catalog.track}:{})}}:{})};
}
export function parsePlan(raw:string):PlanEnvelope {
 if(raw.length>1_000_000)throw Error('קובץ התכנון גדול מדי');const v=JSON.parse(raw);
 if(!v||v.format!=='branchquest-plan'||v.version!==1||!['share','backup'].includes(v.kind)||typeof v.catalogId!=='string'||v.catalogId.length>250)throw Error('קובץ תכנון לא נתמך');
 const plan=decodeAcademic(JSON.stringify(v.plan));
 if(v.kind==='share'&&plan.entries.some(e=>e.status!=='planned'||!scheduled(e)||e.grade!==undefined||e.credits!==undefined||e.waivesPrerequisites!==undefined||e.groupId!==undefined))throw Error('קישור שיתוף כולל מידע מעבר לתכנון עתידי');
 let program:SharedProgram|undefined;
 if(v.program!==undefined){const p=v.program;if(!p||typeof p!=='object'||['officialName','degreeType','catalogYear'].some(k=>typeof p[k]!=='string'||p[k].length>300||/[\u0000-\u001f]/.test(p[k]))||(p.track!==undefined&&(typeof p.track!=='string'||p.track.length>300||/[\u0000-\u001f]/.test(p.track)))||!Array.isArray(p.facultyIds)||p.facultyIds.length>20||p.facultyIds.some((id:unknown)=>typeof id!=='string'||!/^[-\w]{1,80}$/.test(id)))throw Error('פרטי תוכנית לא תקינים');program={officialName:p.officialName,degreeType:p.degreeType,catalogYear:p.catalogYear,facultyIds:p.facultyIds,...(p.track?{track:p.track}:{})};}
 return {format:v.format,version:1,kind:v.kind,catalogId:v.catalogId,plan,...(program?{program}:{})};
}
/** Bounded plain UTF-8 payload. No remote service, source identifiers or automatic import. */
export function sharedPlanURL(envelope:PlanEnvelope,origin:string):string {
 if(envelope.kind!=='share')throw Error('רק תכנון עתידי ניתן לשיתוף בקישור');
 const bytes=new TextEncoder().encode(JSON.stringify(parsePlan(JSON.stringify(envelope)))),encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 if(encoded.length>6000)throw Error('התכנון גדול לקישור אמין. הורידו קובץ שיתוף במקום.');
 return `${origin}/planner/preview#plan=${encoded}`;
}
export function planFromHash(hash:string):PlanEnvelope|null {
 if(!hash.startsWith('#plan='))return null;const encoded=hash.slice(6);if(encoded.length>6000||!/^[\w-]+$/.test(encoded))throw Error('קישור תכנון פגום או גדול מדי');
 const binary=atob(encoded.replace(/-/g,'+').replace(/_/g,'/')),raw=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
 const envelope=parsePlan(raw);if(envelope.kind!=='share')throw Error('גיבוי אישי אינו נתמך בקישור שיתוף');return envelope;
}
/** Adopt future arrangement while preserving the recipient's completions and attempts.
 * Import is additive by default. Replacement only removes explicitly planned records. */
export function mergePlan(state:AcademicState,incoming:PlanEnvelope,replaceFuture=false,index?:CourseIndex):AcademicState {
 const entries=replaceFuture?state.entries.filter(e=>e.status!=='planned'||e.location==='wishlist'): [...state.entries],semesters=[...normalizeSemesters(state.semesters,state.currentSemester).map(s=>({...s}))],mapping=new Map<string,string>();
 // Match option position within a period, never collapse two incoming alternatives into one.
 const used=new Set<string>();
 for(const s of normalizeSemesters(incoming.plan.semesters,incoming.plan.currentSemester)){
  const same=semesters.find(t=>!used.has(t.id)&&samePeriod(t,s)&&((t.alternative??1)===(s.alternative??1))&&(t.name??'')===(s.name??''));
  const id=same?.id??newId();mapping.set(s.id,id);used.add(id);if(!same)semesters.push({...s,id,active:false});
 }
 // A shared arrangement defines which of its alternatives is active, while records remain a copy.
 for(const source of incoming.plan.semesters.filter(s=>s.active!==false)){const id=mapping.get(source.id),target=semesters.find(s=>s.id===id);const historicActive=semesters.find(s=>s.active&&target&&samePeriod(s,target)&&state.entries.some(e=>e.location===s.id&&e.status!=='planned'));if(target&&(!historicActive||historicActive.id===target.id))for(const s of semesters)if(samePeriod(s,target))s.active=s.id===id;}

 const canonical=(id:string)=>index?(resolveCourseId(id,index)??id):id,position=(id:string,location:string)=>JSON.stringify([canonical(id),location]),represented=new Map<string,number>(),requested=new Map<string,number>();
 for(const row of entries)if(completed(row)||row.status==='in-progress'||row.status==='planned'){const key=position(row.courseId,row.location);represented.set(key,(represented.get(key)??0)+row.quantity);}
 const fingerprints=new Set(entries.map(e=>JSON.stringify([e.courseId,e.status,e.location,e.quantity,e.credits])));
 for(const e of incoming.plan.entries){const courseId=incoming.kind==='share'?canonical(e.courseId):e.courseId,location=mapping.get(e.location)??e.location;
  let quantity=e.quantity;
  if(incoming.kind==='share'){const key=position(courseId,location),max=index?(repeatRule(index.get(courseId))?.maxCountedOccurrences??1):e.quantity,wanted=(requested.get(key)??0)+e.quantity,used=represented.get(key)??0;requested.set(key,wanted);quantity=Math.max(0,Math.min(max,wanted)-used);if(!quantity)continue;represented.set(key,used+quantity);}
  const entry={...e,courseId,quantity,id:newId(),location},key=JSON.stringify([entry.courseId,entry.status,entry.location,entry.quantity,entry.credits]);if(incoming.kind==='share'||!fingerprints.has(key)){entries.push(entry);fingerprints.add(key);}else if(incoming.kind==='backup'&&entry.grade!==undefined){const at=entries.findIndex(e=>JSON.stringify([e.courseId,e.status,e.location,e.quantity,e.credits])===key);if(at>=0&&entries[at].grade===undefined)entries[at]={...entries[at],grade:entry.grade};}}
 return decodeAcademic(JSON.stringify({...state,semesters,entries,currentSemester:state.currentSemester??(incoming.plan.currentSemester?mapping.get(incoming.plan.currentSemester)??null:null)}));
}
export function downloadPlan(text:string,filename:string){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
