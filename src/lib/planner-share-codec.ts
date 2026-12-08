import {decodeAcademic,semesterPeriod,type AcademicEntry,type Semester,type Season} from './academic';
import type {PlanEnvelope} from './planner-transfer';
const seasons:Record<string,Season>={w:'winter',s:'spring',u:'summer'},letters={winter:'w',spring:'s',summer:'u'};
export const SHARE_FRAGMENT_LIMIT=6000;
/** Public v2 grammar: year+season[!inactive]:id[-id*quantity]~semester.
 * Only optional names and current-column index use extra fields. No private state or IDs. */
export function compactShareHash(envelope:PlanEnvelope):string {
 const {plan}=envelope,rows=new Map<string,AcademicEntry[]>();for(const e of plan.entries){const group=rows.get(e.location)??[];group.push(e);rows.set(e.location,group);}
 const terms=plan.semesters.map(s=>`${s.year}${letters[s.season]}${s.active===false?'!':''}:${(rows.get(s.id)??[]).map(e=>e.courseId+(e.quantity===1?'':`*${e.quantity}`)).join('-')}`).join('~');
 const fields=[`v=2`,`d=${encodeURIComponent(envelope.catalogId)}`,`s=${terms}`];
 const current=plan.semesters.findIndex(s=>s.id===plan.currentSemester);if(current>=0)fields.push('c='+current.toString(36));
 plan.semesters.forEach((s,i)=>{if(s.name)fields.push(`n${i.toString(36)}=${encodeURIComponent(s.name)}`);});
 const hash='#'+fields.join('&');if(hash.length-1>SHARE_FRAGMENT_LIMIT)throw Error('התכנון גדול לקישור אמין. הורידו קובץ שיתוף במקום.');return hash;
}
export function decodeCompactShare(hash:string):PlanEnvelope {
 if(hash.length-1>SHARE_FRAGMENT_LIMIT||/%(?![a-f0-9]{2})/i.test(hash))throw Error('קישור תכנון פגום או גדול מדי');
 const params=new URLSearchParams(hash.slice(1)),seen=new Set<string>();
 for(const [key] of params){if(seen.has(key)||!['v','d','s','c'].includes(key)&&!/^n[0-9a-z]{1,2}$/.test(key))throw Error('שדה שיתוף לא נתמך');seen.add(key);}
 if(params.get('v')!=='2'||!params.has('d')||!params.has('s'))throw Error('גרסת שיתוף לא נתמכת');
 const catalogId=params.get('d')!;if(catalogId.length>250||/[\u0000-\u001f\ufffd]/.test(catalogId))throw Error('מזהה קטלוג לא תקין');
 const source=params.get('s')!,parts=source===''?[]:source.split('~');if(parts.length>64)throw Error('יותר מדי סמסטרים');
 const semesters:Semester[]=[],entries:AcademicEntry[]=[],active=new Map<number,number>();
 for(const [i,term] of parts.entries()){
  const match=/^(\d{4})([wsu])(!?):(.*)$/.exec(term);if(!match)throw Error('סמסטר שיתוף לא תקין');
  const s:Semester={id:'shared-s'+i,year:Number(match[1]),season:seasons[match[2]],active:match[3]!== '!'};
  if(s.year<1950||s.year>2200)throw Error('שנת סמסטר לא תקינה');
  const name=params.get('n'+i.toString(36));if(name!==null){if(!name||name.length>80||/[\u0000-\u001f\ufffd]/.test(name))throw Error('שם סמסטר לא תקין');s.name=name;}
  semesters.push(s);active.set(semesterPeriod(s),(active.get(semesterPeriod(s))??0)+(s.active?1:0));
  for(const course of match[4]===''?[]:match[4].split('-')){const c=/^(\d{6,8})(?:\*([1-8]))?$/.exec(course);if(!c||entries.length>=3000)throw Error('רשומת קורס בשיתוף אינה תקינה');entries.push({id:'shared-e'+entries.length,courseId:c[1],quantity:c[2]?Number(c[2]):1,status:'planned',location:s.id});}
 }
 for(const count of active.values())if(count!==1)throw Error('יש לבחור אפשרות פעילה אחת בכל סמסטר');
 for(const key of seen)if(key.startsWith('n')&&(!/^(?:0|[1-9a-z][0-9a-z]?)$/.test(key.slice(1))||parseInt(key.slice(1),36)>=semesters.length))throw Error('שם ללא סמסטר');
 const current=params.get('c');if(current!==null&&(!/^(?:0|[1-9a-z][0-9a-z]?)$/.test(current)||parseInt(current,36)>=semesters.length))throw Error('סמסטר נוכחי לא תקין');
 const currentSemester=current===null?null:semesters[parseInt(current,36)].id;
 if(currentSemester&&semesters.find(s=>s.id===currentSemester)?.active===false)throw Error('סמסטר נוכחי לא פעיל');
 return {format:'branchquest-plan',version:1,kind:'share',catalogId,plan:decodeAcademic(JSON.stringify({version:2,semesters,entries,currentSemester,legacyMigrated:true}))};
}
