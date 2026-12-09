import {decodeAcademic,semesterPeriod,type AcademicEntry,type Semester,type Season} from './academic';
import {decodePublicPlan,meaningfulShare,PUBLIC_SHARE_RECORD_LIMIT,type SharedCourse,type SharedExemption} from './planner-public';
import type {PlanEnvelope} from './planner-transfer';
const seasons:Record<string,Season>={w:'winter',s:'spring',u:'summer'},letters={winter:'w',spring:'s',summer:'u'};
export const SHARE_FRAGMENT_LIMIT=6000;
const course=(e:SharedCourse)=>e.courseId+(e.quantity===1?'':`*${e.quantity}`);
/** v3 adds optional wishlist/exemption lists and original labels for selected options.
 * It remains an arrangement payload: no academic UUIDs, grades or credit overrides. */
export function compactShareHash(envelope:PlanEnvelope):string {
 if(!meaningfulShare(envelope))throw Error('בחרו סמסטר או רשימה עם קורסים לשיתוף.');
 const {plan}=envelope,rows=new Map<string,AcademicEntry[]>();for(const e of plan.entries){const group=rows.get(e.location)??[];group.push(e);rows.set(e.location,group);}
 const terms=plan.semesters.map(s=>`${s.year}${letters[s.season]}${s.active===false?'!':''}:${(rows.get(s.id)??[]).map(course).join('-')}`).join('~');
 const fields=['v=3',`d=${encodeURIComponent(envelope.catalogId)}`];if(plan.semesters.length)fields.push('s='+terms);
 const current=plan.semesters.findIndex(s=>s.id===plan.currentSemester);if(current>=0)fields.push('c='+current.toString(36));
 plan.semesters.forEach((s,i)=>{if(s.name)fields.push(`n${i.toString(36)}=${encodeURIComponent(s.name)}`);const group=plan.semesters.filter(t=>semesterPeriod(s)===semesterPeriod(t));if(s.alternative!==undefined&&(group.length===1||s.alternative!==group.indexOf(s)+1))fields.push(`a${i.toString(36)}=${s.alternative}`);});
 if(envelope.sections?.wishlist?.length)fields.push('w='+envelope.sections.wishlist.map(course).join('-'));
 if(envelope.sections?.exemptions?.length)fields.push('e='+envelope.sections.exemptions.map(e=>e.courseId+(e.type==='credit'?'c':'z')+(e.quantity===1?'':`*${e.quantity}`)).join('-'));
 const hash='#'+fields.join('&');if(hash.length-1>SHARE_FRAGMENT_LIMIT)throw Error('התכנון גדול לקישור אמין. הורידו קובץ שיתוף במקום.');return hash;
}
export function decodeCompactShare(hash:string):PlanEnvelope {
 if(hash.length-1>SHARE_FRAGMENT_LIMIT||/%(?![a-f0-9]{2})/i.test(hash))throw Error('קישור תכנון פגום או גדול מדי');
 const params=new URLSearchParams(hash.slice(1)),version=params.get('v'),modern=version==='3',seen=new Set<string>();
 for(const [key] of params){if(seen.has(key)||!['v','d','s','c',...(modern?['w','e']:[])].includes(key)&&!(modern?/^[na][0-9a-z]{1,2}$/:/^n[0-9a-z]{1,2}$/).test(key))throw Error('שדה שיתוף לא נתמך');seen.add(key);}
 if(!['2','3'].includes(version??'')||!params.has('d')||!modern&&!params.has('s'))throw Error('גרסת שיתוף לא נתמכת');
 const catalogId=params.get('d')!;if(catalogId.length>250||/[\u0000-\u001f\ufffd]/.test(catalogId))throw Error('מזהה קטלוג לא תקין');
 const source=params.get('s')??'',parts=source===''?[]:source.split('~');if(parts.length>64)throw Error('יותר מדי סמסטרים');
 const semesters:Semester[]=[],entries:AcademicEntry[]=[],active=new Map<number,number>();
 for(const [i,term] of parts.entries()){
  const match=/^(\d{4})([wsu])(!?):(.*)$/.exec(term);if(!match)throw Error('סמסטר שיתוף לא תקין');
  const s:Semester={id:'shared-s'+i,year:Number(match[1]),season:seasons[match[2]],active:match[3]!== '!'};
  if(s.year<1950||s.year>2200)throw Error('שנת סמסטר לא תקינה');
  const name=params.get('n'+i.toString(36));if(name!==null){if(!name||name.length>80||/[\u0000-\u001f\ufffd]/.test(name))throw Error('שם סמסטר לא תקין');s.name=name;}
  const option=params.get('a'+i.toString(36));if(option!==null){if(!/^[1-9]\d?$/.test(option)||Number(option)>64)throw Error('מספר אפשרות לא תקין');s.alternative=Number(option);}
  semesters.push(s);active.set(semesterPeriod(s),(active.get(semesterPeriod(s))??0)+(s.active?1:0));
  for(const item of match[4]===''?[]:match[4].split('-')){const c=/^(\d{6,8})(?:\*([1-8]))?$/.exec(item);if(!c||entries.length>=3000)throw Error('רשומת קורס בשיתוף אינה תקינה');entries.push({id:'shared-e'+entries.length,courseId:c[1],quantity:c[2]?Number(c[2]):1,status:'planned',location:s.id});}
 }
 for(const count of active.values())if(modern?count>1:count!==1)throw Error('אפשרות פעילה לא תקינה');
 for(const key of seen)if(/^[na]/.test(key)&&(!/^(?:0|[1-9a-z][0-9a-z]?)$/.test(key.slice(1))||parseInt(key.slice(1),36)>=semesters.length))throw Error('שדה ללא סמסטר');
 const current=params.get('c');if(current!==null&&(!/^(?:0|[1-9a-z][0-9a-z]?)$/.test(current)||parseInt(current,36)>=semesters.length))throw Error('סמסטר נוכחי לא תקין');
 const currentSemester=current===null?null:semesters[parseInt(current,36)].id;
 if(currentSemester&&semesters.find(s=>s.id===currentSemester)?.active===false)throw Error('סמסטר נוכחי לא פעיל');
 const lists=(key:'w'|'e')=>{const raw=params.get(key);if(raw===null)return undefined;if(!raw)throw Error('רשימת שיתוף ריקה');return raw.split('-').map(item=>{const c=(key==='w'?/^(\d{6,8})(?:\*([1-8]))?$/:/^(\d{6,8})([cz])(?:\*([1-8]))?$/).exec(item);if(!c)throw Error('רשימת שיתוף לא תקינה');return {courseId:c[1],quantity:Number(c[key==='w'?2:3]??1),...(key==='e'?{type:c[2]==='c'?'credit':'zero'}:{})};});};
 const wishlist=lists('w') as SharedCourse[]|undefined,exemptions=lists('e') as SharedExemption[]|undefined;
 if(entries.length+(wishlist?.length??0)+(exemptions?.length??0)>PUBLIC_SHARE_RECORD_LIMIT)throw Error('יותר מדי קורסים בשיתוף');
 const raw={version:2,semesters,entries,currentSemester,legacyMigrated:true},envelope:PlanEnvelope={format:'branchquest-plan',version:modern?2:1,kind:'share',catalogId,plan:modern?decodePublicPlan(raw):decodeAcademic(JSON.stringify(raw)),...(wishlist||exemptions?{sections:{...(wishlist?{wishlist}:{}),...(exemptions?{exemptions}:{})}}:{})};
 if(modern&&!meaningfulShare(envelope))throw Error('השיתוף ריק');return envelope;
}
