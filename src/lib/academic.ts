import type {Course} from '../types';
import {resolveCourseId, type CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';

export const ACADEMIC_KEY='course-tree.academic';
export const ACADEMIC_LIMIT=1_000_000;
export const STATUS_LABELS={review:'לבחינה אישית',completed:'הושלם','in-progress':'בלימוד',planned:'מתוכנן','exempt-credit':'פטור עם ניקוד','exempt-zero':'פטור ללא ניקוד',failed:'ניסיון שלא הושלם'} as const;
export type AcademicStatus=keyof typeof STATUS_LABELS;
export type Season='winter'|'spring'|'summer';
export const SEASONS:Record<Season,string>={winter:'חורף',spring:'אביב',summer:'קיץ'};
export interface Semester {id:string;year:number;season:Season;name?:string;active?:boolean;alternative?:number}
export interface AcademicEntry {id:string;courseId:string;status:AcademicStatus;location:string;quantity:number;credits?:number;groupId?:string;grade?:number;waivesPrerequisites?:boolean;sourceSemester?:Pick<Semester,'year'|'season'>;attemptSemester?:Pick<Semester,'year'|'season'>;archived?:boolean}
export interface AcademicState {version:1|2|3;semesters:Semester[];currentSemester:string|null;entries:AcademicEntry[];legacyMigrated:boolean}
export const newId=()=>crypto.randomUUID();
/** year is the START of the academic year: winter 2026, spring/summer 2027 share 2026–2027. */
export const semesterPeriod=(s:Semester)=>s.year*3+['winter','spring','summer'].indexOf(s.season);
export const samePeriod=(a:Semester,b:Semester)=>semesterPeriod(a)===semesterPeriod(b);
export const semesterLabel=(s:Semester)=>`${SEASONS[s.season]} \u2066${s.year}–${s.year+1}\u2069${s.name?' · '+s.name:''}${s.alternative?' — אפשרות '+s.alternative:''}`;
/** Stable chronological ordering, one active arrangement per academic period. */
export function normalizeSemesters(semesters:readonly Semester[],current:string|null=null):Semester[]{
 const sorted=[...semesters].sort((a,b)=>semesterPeriod(a)-semesterPeriod(b)),groups=new Map<number,Semester[]>();
 for(const s of sorted){const key=semesterPeriod(s),group=groups.get(key)??[];group.push(s);groups.set(key,group);}
 return sorted.map(s=>{const group=groups.get(semesterPeriod(s))!,active=group.find(x=>x.active===true)??group.find(x=>x.id===current&&x.active!==false)??group.find(x=>x.active!==false)??group[0];return {...s,active:s.id===active.id,alternative:group.length>1?group.findIndex(x=>x.id===s.id)+1:undefined};});
}
export function activeEntry(state:AcademicState,entry:AcademicEntry):boolean{
 if(entry.archived)return false;
 if(exemption(entry))return entry.location!=='wishlist';
 if(!scheduled(entry))return true;const target=state.semesters.find(s=>s.id===entry.location);if(!target||target.active===false)return false;
 const group=state.semesters.filter(s=>samePeriod(s,target)),chosen=group.find(s=>s.active===true)??group.find(s=>s.id===state.currentSemester&&s.active!==false)??group.find(s=>s.active!==false)??group[0];return chosen.id===target.id;
}
export const exemption=(e:AcademicEntry)=>e.status==='exempt-credit'||e.status==='exempt-zero';
/** An entry represents a specific named course, never a general degree waiver.
 * Recognition and awarded credits are separate. The old opt-in flag is retained
 * only as legacy backup metadata; it incorrectly disabled official exemptions. */
export const fulfillsCourse=(e:AcademicEntry)=>e.status==='completed'||exemption(e);
export const prerequisiteCompletion=fulfillsCourse;
export const completed=fulfillsCourse;
export const scheduled=(e:AcademicEntry)=>!['wishlist','unassigned','exemptions'].includes(e.location);
/** Shared by forms and mutation guards; decoding remains tolerant of old saved history. */
export function compatibleLocation(status:AcademicStatus,location:string,semesters:readonly Semester[]):boolean {
 if(semesters.some(s=>s.id===location))return true;
 if(status==='in-progress')return false;
 if(location==='unassigned')return true;
 if(location==='wishlist')return status==='planned'||status==='review';
 return location==='exemptions'&&(status==='exempt-credit'||status==='exempt-zero');
}
export function safeLocation(status:AcademicStatus,location:string,state:AcademicState):string {
 if(compatibleLocation(status,location,state.semesters))return location;
 if(status==='in-progress')return state.currentSemester??state.semesters[0]?.id??'';
 return status==='exempt-credit'||status==='exempt-zero'?'exemptions':'unassigned';
}
export function emptyAcademic(year=new Date().getFullYear()):AcademicState {
 const semesters=[0,1,2,3].map(n=>({id:`initial-${n}`,year:year+Math.floor(n/2),season:(n%2?'spring':'winter') as Season}));
 return {version:2,semesters:normalizeSemesters(semesters),currentSemester:semesters[0].id,entries:[],legacyMigrated:false};
}
function record(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v);}
function token(v:unknown,max=100):v is string{return typeof v==='string'&&v.length>0&&v.length<=max&&/^[\w.:-]+$/.test(v);}
/** Strict allowlist: retain only explicit academic fields, never names, identifying text, URLs or prototypes. */
export function decodeAcademic(raw:string):AcademicState {
 if(raw.length>ACADEMIC_LIMIT)throw Error('קובץ התכנון גדול מדי');
 const v:unknown=JSON.parse(raw);
 if(!record(v)||(v.version!==1&&v.version!==2&&v.version!==3)||!Array.isArray(v.semesters)||!Array.isArray(v.entries)||v.semesters.length>64||v.entries.length>3000)throw Error('פורמט תכנון לא נתמך');
 const semesters:Semester[]=[],entries:AcademicEntry[]=[],ids=new Set<string>(),entryIds=new Set<string>();
 for(const s of v.semesters){
  if(!record(s)||!token(s.id)||ids.has(s.id)||['wishlist','unassigned','exemptions'].includes(s.id)||!Number.isInteger(s.year)||Number(s.year)<1950||Number(s.year)>2200||!Object.hasOwn(SEASONS,String(s.season)))throw Error('סמסטר לא תקין');
  if(s.active!==undefined&&typeof s.active!=='boolean')throw Error('אפשרות סמסטר לא תקינה');
  if(s.name!==undefined&&(typeof s.name!=='string'||s.name.length>80||/[\u0000-\u001f]/.test(s.name)))throw Error('שם סמסטר לא תקין');
  ids.add(s.id);semesters.push({id:s.id,year:Number(s.year),season:s.season as Season,...(typeof s.active==='boolean'?{active:s.active}:{}),...(s.name?{name:s.name as string}:{})});
 }
 for(const e of v.entries){
  if(!record(e)||!token(e.id)||entryIds.has(e.id)||typeof e.courseId!=='string'||!/^\d{6,8}$/.test(e.courseId)||!Object.hasOwn(STATUS_LABELS,String(e.status))||typeof e.location!=='string'||(!ids.has(e.location)&&!['wishlist','unassigned','exemptions'].includes(e.location))||!Number.isInteger(e.quantity)||Number(e.quantity)<1||Number(e.quantity)>8)throw Error('רשומת קורס לא תקינה');
  if(e.credits!==undefined&&(typeof e.credits!=='number'||!Number.isFinite(e.credits)||e.credits<0||e.credits>100))throw Error('ניקוד לא תקין');
  if(e.grade!==undefined&&(typeof e.grade!=='number'||!Number.isFinite(e.grade)||e.grade<0||e.grade>100))throw Error('ציון לא תקין');
  if(e.sourceSemester!==undefined&&(!record(e.sourceSemester)||!Number.isInteger(e.sourceSemester.year)||Number(e.sourceSemester.year)<1950||Number(e.sourceSemester.year)>2200||!Object.hasOwn(SEASONS,String(e.sourceSemester.season))))throw Error('סמסטר מקור לא תקין');
  if(e.archived!==undefined&&typeof e.archived!=='boolean')throw Error('היסטוריה לא תקינה');
  if(e.attemptSemester!==undefined&&(!record(e.attemptSemester)||!Number.isInteger(e.attemptSemester.year)||Number(e.attemptSemester.year)<1950||Number(e.attemptSemester.year)>2200||!Object.hasOwn(SEASONS,String(e.attemptSemester.season))))throw Error('סמסטר ניסיון לא תקין');
  if(e.waivesPrerequisites!==undefined&&typeof e.waivesPrerequisites!=='boolean')throw Error('הכרה בקדמים לא תקינה');
  if(e.groupId!==undefined&&!token(e.groupId,250))throw Error('קבוצת דרישות לא תקינה');
  entryIds.add(e.id);entries.push({id:e.id,courseId:e.courseId,status:e.status as AcademicStatus,location:e.location,quantity:Number(e.quantity),...(e.credits!==undefined?{credits:e.credits as number}:{}),...(e.groupId?{groupId:e.groupId as string}:{}),...(e.grade!==undefined?{grade:e.grade as number}:{}),...(e.waivesPrerequisites!==undefined?{waivesPrerequisites:e.waivesPrerequisites as boolean}:{}),...(e.archived===true?{archived:true}:{}),...(record(e.attemptSemester)?{attemptSemester:{year:Number(e.attemptSemester.year),season:e.attemptSemester.season as Season}}:{}),...(record(e.sourceSemester)?{sourceSemester:{year:Number(e.sourceSemester.year),season:e.sourceSemester.season as Season}}:{})});
 }
 if(v.currentSemester!==null&&(typeof v.currentSemester!=='string'||!ids.has(v.currentSemester)))throw Error('סמסטר נוכחי לא תקין');
 const sorted=normalizeSemesters(semesters,v.currentSemester as string|null),current=sorted.find(s=>s.id===v.currentSemester),currentSemester=current?.active===false?(sorted.find(s=>samePeriod(s,current)&&s.active)?.id??null):v.currentSemester as string|null;
 return {version:v.version===3||entries.some(e=>e.archived||e.attemptSemester)?3:2,semesters:sorted,entries,currentSemester,legacyMigrated:v.legacyMigrated===true};
}
/** Personal marks are migrated once as review items, never as completed academic work.
 * Original tree storage is read only, including unknown numeric course identifiers. */
export function migrateMarks(state:AcademicState,raw:string|null):AcademicState {
 if(state.legacyMigrated)return state;
 let marks:string[]=[],quantities:Record<string,unknown>={};
 try{if(raw&&raw.length<=2_000_000){const parsed=JSON.parse(raw),value=record(parsed.progress)?parsed.progress:parsed;marks=Array.isArray(value.markedCourseIds)?value.markedCourseIds:[];quantities=record(value.markedCourseQuantities)?value.markedCourseQuantities:{};}}catch{/* Keep original storage untouched. */}
 const existing=new Set(state.entries.map(e=>e.courseId));
 const entries=marks.filter((id,i)=>typeof id==='string'&&/^\d{6,8}$/.test(id)&&marks.indexOf(id)===i&&!existing.has(id)).slice(0,3000-state.entries.length).map(courseId=>({id:`legacy-${courseId}`,courseId,status:'review' as const,location:'unassigned',quantity:Math.max(1,Math.min(8,Number.isSafeInteger(quantities[courseId])?Number(quantities[courseId]):1))}));
 return {...state,entries:[...state.entries,...entries],legacyMigrated:true};
}
export type AcademicAction=
 |{type:'put';entry:AcademicEntry}
 |{type:'remove';id:string}
 |{type:'move';id:string;location:string;before?:string}
 |{type:'semester';semester:Semester;before?:string}
 |{type:'remove-semester';id:string}
 |{type:'reorder-semester';id:string;direction:-1|1}
 |{type:'current';id:string|null}
 |{type:'replace';state:AcademicState}
 |{type:'clear-future'}
 |{type:'clear-semester';id:string}
 |{type:'complete-semester';id:string}
 |{type:'activate-semester';id:string}
 |{type:'duplicate-semester';id:string;newSemesterId:string;entries:AcademicEntry[]}
 |{type:'reset'};
export function academicReducer(state:AcademicState,action:AcademicAction):AcademicState {
 let next=state;
 switch(action.type){
  case 'put':if(!compatibleLocation(action.entry.status,action.entry.location,state.semesters))throw Error('מיקום אינו מתאים למצב האקדמי');next={...state,entries:state.entries.some(e=>e.id===action.entry.id)?state.entries.map(e=>e.id===action.entry.id?action.entry:e):[...state.entries,action.entry]};break;
  case 'remove':next={...state,entries:state.entries.filter(e=>e.id!==action.id)};break;
  case 'move':{
   const entry=state.entries.find(e=>e.id===action.id);if(!entry)return state;if(!compatibleLocation(entry.status,action.location,state.semesters))throw Error('מיקום אינו מתאים למצב האקדמי');
   const entries=state.entries.filter(e=>e.id!==action.id),at=entries.findIndex(e=>e.id===action.before);
   const moved={...entry,location:action.location};entries.splice(at<0?entries.length:at,0,moved);if(entry.location===action.location&&entries.every((e,n)=>e.id===state.entries[n].id))return state;next={...state,entries};break;
  }
  case 'semester':{
   if(state.semesters.some(s=>s.id===action.semester.id)){next={...state,semesters:state.semesters.map(s=>s.id===action.semester.id?action.semester:s)};break;}
   const semesters=[...state.semesters],at=semesters.findIndex(s=>s.id===action.before);semesters.splice(at<0?semesters.length:at,0,action.semester);next={...state,semesters};break;
  }
  case 'remove-semester':if(state.entries.some(e=>e.location===action.id))return state;next={...state,semesters:state.semesters.filter(s=>s.id!==action.id),currentSemester:state.currentSemester===action.id?null:state.currentSemester};break;
  case 'reorder-semester':return decodeAcademic(JSON.stringify(state)); /* Chronology is no longer manually reorderable. */
  /* legacy action remains safe for older components */
  /* case previously moved columns irrespective of dates */
  case 'activate-semester':{
   const target=state.semesters.find(s=>s.id===action.id);if(!target)return state;
   next={...state,semesters:state.semesters.map(s=>samePeriod(s,target)?{...s,active:s.id===target.id}:s),currentSemester:state.semesters.some(s=>s.id===state.currentSemester&&samePeriod(s,target))?target.id:state.currentSemester};break;
  }
  case 'duplicate-semester':{
   const original=state.semesters.find(s=>s.id===action.id);if(!original)return state;
   next={...state,semesters:[...normalizeSemesters(state.semesters,state.currentSemester),{...original,id:action.newSemesterId,active:false}],entries:[...state.entries,...action.entries]};break;
  }
  case 'current':{const target=state.semesters.find(s=>s.id===action.id);next={...state,currentSemester:action.id,semesters:target?state.semesters.map(s=>samePeriod(s,target)?{...s,active:s.id===target.id}:s):state.semesters};break;}
  case 'complete-semester':if(!state.semesters.some(s=>s.id===action.id)||!state.entries.some(e=>!e.archived&&e.location===action.id&&(e.status==='planned'||e.status==='in-progress')))return state;next={...state,entries:state.entries.map(e=>!e.archived&&e.location===action.id&&(e.status==='planned'||e.status==='in-progress')?{...e,status:'completed' as const}:e)};break;
  case 'clear-semester':if(!state.semesters.some(s=>s.id===action.id)||!state.entries.some(e=>e.location===action.id))return state;next={...state,entries:state.entries.filter(e=>e.archived||e.location!==action.id)};break;
  case 'clear-future':next={...state,entries:state.entries.filter(e=>e.archived||e.status!=='planned'||e.location==='wishlist')};break;
  case 'replace':if(action.state===state)return state;next=action.state;break;
  case 'reset':next={version:2,semesters:[],currentSemester:null,entries:[],legacyMigrated:true};break;
 }
 // Pin academic chronology before a visual move, date edit or replacement.
 next=pinAcademicAttempts(state,next);
 // Validate mutations as well as file imports. A rejected operation cannot corrupt saved state.
 return decodeAcademic(JSON.stringify(next));
}
/** A placement is editable; a recorded attempt's chronology is independent. Older
 * saved records are pinned only when edited, without a destructive migration. */
export function pinAcademicAttempts(previous:AcademicState,next:AcademicState):AcademicState {
 const old=new Map(previous.entries.map(e=>[e.id,e])),terms=new Map(previous.semesters.map(s=>[s.id,s])),nextTerms=new Map(next.semesters.map(s=>[s.id,s]));let changed=false;
 const entries=next.entries.map(e=>{
  if(e.attemptSemester||e.sourceSemester||exemption(e)||!['completed','failed'].includes(e.status))return e;
  const before=old.get(e.id),oldTerm=before?terms.get(before.location):undefined,newTerm=nextTerms.get(e.location);
  if(before&&before.location===e.location&&oldTerm?.year===newTerm?.year&&oldTerm?.season===newTerm?.season)return e;
  const term=before&&['completed','failed'].includes(before.status)?before.attemptSemester??before.sourceSemester??terms.get(before.location):nextTerms.get(e.location);
  if(!term)return e;changed=true;return {...e,attemptSemester:{year:term.year,season:term.season}};
 });return changed?{...next,entries}:next;
}
export function entryCourse(e:AcademicEntry,index:CourseIndex):Course|undefined{return index.get(resolveCourseId(e.courseId,index)??e.courseId);}
export function entryCredits(e:AcademicEntry,index:CourseIndex):number|undefined {
 if(e.status==='exempt-zero'||e.status==='failed'||e.status==='review'||e.location==='wishlist')return 0;
 const course=entryCourse(e,index),quantity=Math.min(e.quantity,repeatRule(course)?.maxCountedOccurrences??1);
 const credits=e.credits??course?.credits;
 return credits===undefined?undefined:credits*quantity;
}
/** Count a non-repeatable course at most once across attempts and semesters.
 * Confirmed recognition wins over projections; failed attempts remain in history. */
export function creditedEntries(state:AcademicState,index:CourseIndex):AcademicEntry[]{
 const entries=[...state.entries].filter(e=>activeEntry(state,e)&&e.location!=='wishlist'&&e.status!=='review'&&e.status!=='failed'&&(completed(e)||scheduled(e))).sort((a,b)=>Number(completed(b))-Number(completed(a))||(completed(a)&&completed(b)?(entryCredits(b,index)??0)-(entryCredits(a,index)??0):0)||Number(b.status==='in-progress')-Number(a.status==='in-progress'));
 const counts=new Map<string,number>(),exemptionOptions=new Map<string,string>(),result:AcademicEntry[]=[];
 for(const e of entries){const course=entryCourse(e,index),id=course?.id??e.courseId,s=state.semesters.find(s=>s.id===e.location);if(exemption(e)&&(e.sourceSemester||s)){const origin=e.sourceSemester??s!;const key=JSON.stringify([id,semesterPeriod({...origin,id:'origin'})]),owner=exemptionOptions.get(key);if(owner&&owner!==e.location)continue;exemptionOptions.set(key,e.location);}const max=repeatRule(course)?.maxCountedOccurrences??1,used=counts.get(id)??0,quantity=Math.min(e.quantity,max-used);if(quantity>0){result.push({...e,quantity});counts.set(id,used+quantity);}}
 return result;
}
/** Select the same record for a tree badge and its editor action. */
export function academicBadgeEntries(state:AcademicState,index:CourseIndex):Map<string,AcademicEntry>{
 const out=new Map<string,AcademicEntry>();
 for(const e of state.entries.filter(e=>activeEntry(state,e))){const id=resolveCourseId(e.courseId,index)??e.courseId;if(!out.has(id)||completed(e))out.set(id,e);}
 return out;
}
export function academicBadges(state:AcademicState,index:CourseIndex):Map<string,string>{
 return new Map([...academicBadgeEntries(state,index)].map(([id,e])=>[id,e.location==='wishlist'?'ברשימת הרצויים':STATUS_LABELS[e.status]]));
}

/** Academic evidence for the timeless tree view; semester eligibility applies dates separately. */
export function fulfilledCourseIds(state:AcademicState,index:CourseIndex):ReadonlySet<string>{
 return new Set(state.entries.filter(e=>activeEntry(state,e)&&e.location!=='wishlist'&&fulfillsCourse(e)).map(e=>resolveCourseId(e.courseId,index)??e.courseId));
}
