import {activeEntry,completed,creditedEntries,decodeAcademic,exemption,newId,normalizeSemesters,semesterPeriod,type AcademicEntry,type AcademicState,type Semester,type Season} from './academic';
import {resolveCourseId,type CourseIndex} from './graph';
import {repeatRule} from './repeatable-courses';
import type {PlanEnvelope} from './planner-transfer';
export type ImportScope='add'|'selected'|'all';
export interface SemesterDestination {sourceId:string;year:number;season:Season;name?:string;targetId?:string;createNew?:boolean}
export interface ExemptionChoice {index:number;type:'credit'|'zero';credits?:number;quantity?:number}
export interface ShareImportOptions {semesters:SemesterDestination[];wishlist:number[];exemptions:ExemptionChoice[];exemptionsConfirmed:boolean;scope:ImportScope;includeFulfilled:boolean}
export interface ImportSkip {courseId:string;reason:'completed'|'exemption'|'enrolled'|'existing';quantity:number;section:'semester'|'wishlist'|'exemption'}
export interface ImportDestination extends SemesterDestination {id?:string;kind:'new-period'|'alternative'|'reuse'|'replace'|'fulfilled';active?:boolean}
export interface ImportSummary {newPeriods:number;newAlternatives:number;reused:number;plannedAdded:number;wishlistAdded:number;exemptionsAdded:number;plannedRemoved:number;protectedPlanning:number;skipped:ImportSkip[];destinations:ImportDestination[];removedFrom:string[]}
export interface PreparedShareImport {state:AcademicState;summary:ImportSummary;changed:boolean}
export function defaultImportOptions(incoming:PlanEnvelope,singleSemester?:string):ShareImportOptions {
 return {semesters:incoming.plan.semesters.filter(s=>!singleSemester||s.id===singleSemester).map(s=>({sourceId:s.id,year:s.year,season:s.season,...(s.name?{name:s.name}:{})})),wishlist:!incoming.plan.semesters.length&&!incoming.sections?.exemptions?.length?(incoming.sections?.wishlist??[]).map((_,i)=>i):[],exemptions:[],exemptionsConfirmed:false,scope:'add',includeFulfilled:false};
}
/** Even a planned record can carry personal history. Replacement never removes
 * a numerical grade or a personal credit/recognition override. */
export const replaceablePlanning=(e:AcademicEntry)=>!e.archived&&e.status==='planned'&&e.location!=='wishlist'&&e.grade===undefined&&e.credits===undefined&&e.waivesPrerequisites===undefined&&e.groupId===undefined&&e.sourceSemester===undefined&&e.attemptSemester===undefined;
const nameKey=(name?:string)=>(name??'').normalize('NFC').trim();

/** Pure, bounded preview. Draft IDs are deterministic and never touch storage.
 * Signatures use destination period, name, ordered canonical IDs and quantities;
 * alternative numbers and imported UUIDs never participate in identity. */
export function prepareShareImport(state:AcademicState,incoming:PlanEnvelope,options:ShareImportOptions,index:CourseIndex=new Map()):PreparedShareImport {
 if(incoming.kind!=='share')throw Error('גיבוי אישי אינו תוכנית שיתוף');
 if(!['add','selected','all'].includes(options.scope))throw Error('תחום החלפה לא תקין');
 const sourceTerms=new Map(incoming.plan.semesters.map(s=>[s.id,s])),selected=new Map<string,SemesterDestination>(),period=(s:Pick<Semester,'year'|'season'>)=>semesterPeriod({...s,id:'period'});
 for(const target of options.semesters){if(!sourceTerms.has(target.sourceId)||selected.has(target.sourceId)||!Number.isInteger(target.year)||target.year<1950||target.year>2200||!['winter','spring','summer'].includes(target.season)||target.name!==undefined&&(target.name.length>80||/[\u0000-\u001f]/.test(target.name)))throw Error('יעד סמסטר לא תקין');if(target.createNew!==undefined&&typeof target.createNew!=='boolean'||target.createNew&&target.targetId!==undefined)throw Error('יעד סמסטר לא תקין');selected.set(target.sourceId,{...target});}
 if(options.scope!=='add'&&!selected.size)throw Error('בחרו סמסטרים לפני החלפת תכנון');
 const summary:ImportSummary={newPeriods:0,newAlternatives:0,reused:0,plannedAdded:0,wishlistAdded:0,exemptionsAdded:0,plannedRemoved:0,protectedPlanning:0,skipped:[],destinations:[],removedFrom:[]};
 const canonical=(id:string)=>resolveCourseId(id,index)??id,maxQuantity=(id:string)=>repeatRule(index.get(canonical(id)))?.maxCountedOccurrences??1,quantity=(e:{courseId:string;quantity:number})=>Math.min(e.quantity,maxQuantity(e.courseId));
 const semesters=normalizeSemesters(state.semesters,state.currentSemester).map(s=>({...s})),existingPeriods=new Set(semesters.map(period)),byPeriod=new Map<number,Semester[]>();
 for(const s of semesters){const group=byPeriod.get(period(s))??[];group.push(s);byPeriod.set(period(s),group);}
 const sourceRows=new Map<string,AcademicEntry[]>(),originalRows=new Map<string,AcademicEntry[]>();
 for(const e of incoming.plan.entries){const rows=sourceRows.get(e.location)??[];rows.push(e);sourceRows.set(e.location,rows);}
 for(const e of state.entries){if(e.archived)continue;const rows=originalRows.get(e.location)??[];rows.push(e);originalRows.set(e.location,rows);}
 const recognized=new Map<string,{quantity:number;reason:ImportSkip['reason']}>();
 for(const e of creditedEntries(state,index)){if(!(completed(e)||e.status==='in-progress')||!activeEntry(state,e))continue;const id=canonical(e.courseId),old=recognized.get(id),reason=exemption(e)?'exemption':e.status==='completed'?'completed':'enrolled';recognized.set(id,{quantity:(old?.quantity??0)+quantity(e),reason:old?.reason??reason});}
 const signature=(name:string|undefined,rows:readonly {courseId:string;quantity:number;status?:AcademicEntry['status']}[])=>{
  const counted=new Map<string,number>(),placements:(string|number)[][]=[];
  for(const e of rows){const id=canonical(e.courseId);if(e.status&&(e.status==='failed'||e.status==='review'||e.status!=='planned'&&!options.includeFulfilled))continue;if(e.status==='planned'&&!options.includeFulfilled&&maxQuantity(id)===1&&recognized.has(id))continue;const amount=Math.min(quantity(e),maxQuantity(id)-(counted.get(id)??0));if(amount>0){placements.push([id,amount]);counted.set(id,(counted.get(id)??0)+amount);}}
  return JSON.stringify([nameKey(name),placements]);
 };
 const desiredRows=(original:readonly AcademicEntry[],report?:(courseId:string,reason:ImportSkip['reason'],amount:number)=>void)=>{
  const sourceQuantities=new Map<string,number>(),remainingRecognition=new Map<string,number>();
  return original.flatMap(e=>{const id=canonical(e.courseId),seen=sourceQuantities.get(id)??0,capped=Math.min(quantity(e),maxQuantity(id)-seen);sourceQuantities.set(id,seen+capped);if(capped<=0){report?.(id,'existing',quantity(e));return [];}const known=recognized.get(id),remaining=remainingRecognition.get(id)??(options.includeFulfilled?0:known?.quantity??0),covered=Math.min(remaining,capped);remainingRecognition.set(id,remaining-covered);if(covered&&known)report?.(id,known.reason,covered);const amount=capped-covered;return amount?[{courseId:id,quantity:amount}]:[];});
 };
 let entries=[...state.entries];
 const ids=new Set([...state.entries.map(e=>e.id),...state.semesters.map(s=>s.id)]);let serial=0;
 const draftId=()=>{let id:string;do{id='pending-import-'+serial++;}while(ids.has(id));ids.add(id);return id;};
 const skip=(courseId:string,reason:ImportSkip['reason'],amount:number,section:ImportSkip['section'])=>{if(amount>0)summary.skipped.push({courseId,reason,quantity:amount,section});};
 const seenExemptions=new Set<number>(),exemptionRequested=new Map<string,number>(),exemptionRecognition=new Map<string,number>();
 if(options.exemptions.length&&!options.exemptionsConfirmed)throw Error('יש לאשר שהפטורים אושרו עבורכם');
 for(const choice of options.exemptions){
  const source=incoming.sections?.exemptions?.[choice.index];if(!source||!Number.isInteger(choice.index)||seenExemptions.has(choice.index)||!['credit','zero'].includes(choice.type))throw Error('בחירת פטור לא תקינה');seenExemptions.add(choice.index);
  const id=canonical(source.courseId),requested=choice.quantity??source.quantity;if(!Number.isInteger(requested)||requested<1||requested>8)throw Error('כמות פטורים לא תקינה');const prior=exemptionRequested.get(id)??0,capped=Math.min(requested,maxQuantity(id)-prior);exemptionRequested.set(id,prior+capped);const known=recognized.get(id),remaining=exemptionRecognition.get(id)??known?.quantity??0,covered=Math.min(remaining,capped),wanted=capped-covered;exemptionRecognition.set(id,remaining-covered);if(covered&&known)skip(id,known.reason,covered,'exemption');if(!wanted)continue;
  const credits=choice.type==='zero'?0:choice.credits;if(credits===undefined||!Number.isFinite(credits)||credits<0||credits>100)throw Error('יש להזין את הניקוד שאושר עבור כל פטור עם ניקוד');
  entries.push({id:draftId(),courseId:id,status:choice.type==='credit'?'exempt-credit':'exempt-zero',location:'exemptions',quantity:wanted,credits});summary.exemptionsAdded++;
  const previous=recognized.get(id);recognized.set(id,{quantity:(previous?.quantity??0)+wanted,reason:'exemption'});
 }
 const replacementTargets=new Set<string>(),ordered=incoming.plan.semesters.filter(s=>selected.has(s.id));
 if(options.scope==='selected'){
  const existingSignatures=new Map(semesters.map(s=>[s.id,signature(s.name,originalRows.get(s.id)??[])]));
  // Explicit targets remain exact and distinct. Defaults resolve one arrangement
  // per source, without forcing a destination dialog for ordinary full-plan imports.
  for(const destination of selected.values())if(destination.targetId!==undefined){
   const target=semesters.find(s=>s.id===destination.targetId);if(!target||period(target)!==period(destination)||replacementTargets.has(target.id))throw Error('בחרו אפשרות יעד נפרדת לכל סמסטר להחלפה');replacementTargets.add(target.id);
  }
  for(const source of [...ordered.filter(s=>s.active!==false),...ordered.filter(s=>s.active===false)]){
   const destination=selected.get(source.id)!;if(destination.targetId!==undefined||destination.createNew)continue;
   const candidates=(byPeriod.get(period(destination))??[]).filter(s=>!replacementTargets.has(s.id)),desiredKey=signature(destination.name,desiredRows(sourceRows.get(source.id)??[]));
   const target=candidates.find(s=>existingSignatures.get(s.id)===desiredKey)
    ??(destination.name?candidates.find(s=>nameKey(s.name)===nameKey(destination.name)):undefined)
    ??candidates.find(s=>(s.active!==false)===(source.active!==false))??candidates[0];
   if(target){destination.targetId=target.id;replacementTargets.add(target.id);}
  }
 }
 const removalScope=(e:AcademicEntry)=>options.scope==='all'||options.scope==='selected'&&replacementTargets.has(e.location);
 const removed=state.entries.filter(e=>removalScope(e)&&replaceablePlanning(e)),removedIds=new Set(removed.map(e=>e.id));summary.plannedRemoved=removed.length;summary.protectedPlanning=state.entries.filter(e=>removalScope(e)&&e.status==='planned'&&!replaceablePlanning(e)&&e.location!=='wishlist').length;summary.removedFrom=[...new Set(removed.map(e=>e.location))];
 entries=entries.filter(e=>!removedIds.has(e.id));
 const used=new Set<string>(),mapped=new Map<string,string>(),preferred=new Map<number,string>();
 for(const source of ordered){const d=selected.get(source.id)!,key=period(d),old=preferred.get(key);if(!old||sourceTerms.get(old)?.active===false&&source.active!==false)preferred.set(key,source.id);}
 const positions=new Map<string,Map<string,number>>();
 for(const e of entries)if(!e.archived&&(e.status==='planned'||options.includeFulfilled&&(completed(e)||e.status==='in-progress'))){const rows=positions.get(e.location)??new Map<string,number>(),id=canonical(e.courseId);rows.set(id,(rows.get(id)??0)+quantity(e));positions.set(e.location,rows);}
 for(const source of ordered){
  const destination=selected.get(source.id)!,key=period(destination),original=sourceRows.get(source.id)??[],desired=desiredRows(original,(id,reason,amount)=>skip(id,reason,amount,'semester'));
  if(original.length&&!desired.length){summary.destinations.push({...destination,kind:'fulfilled'});continue;}
  const candidates=byPeriod.get(key)??[],desiredKey=signature(destination.name,desired);
  let target:Semester|undefined=options.scope==='selected'&&!destination.createNew?candidates.find(s=>s.id===destination.targetId):candidates.find(s=>!used.has(s.id)&&!(options.scope==='selected'&&replacementTargets.has(s.id))&&signature(s.name,originalRows.get(s.id)??[])===desiredKey);
  if(!target&&options.scope==='all'&&!destination.createNew)target=candidates.find(s=>!used.has(s.id)&&nameKey(s.name)===nameKey(destination.name)&&(originalRows.get(s.id)??[]).every(replaceablePlanning));
  let kind:ImportDestination['kind'];
  if(target){if(used.has(target.id))throw Error('לא ניתן להעתיק שתי אפשרויות לאותו יעד');kind=options.scope==='selected'&&!destination.createNew?'replace':'reuse';summary.reused++;}
  else{
   const first=!byPeriod.has(key);target={id:draftId(),year:destination.year,season:destination.season,...(destination.name?{name:destination.name}:{}),active:!existingPeriods.has(key)&&preferred.get(key)===source.id};semesters.push(target);const group=byPeriod.get(key)??[];group.push(target);byPeriod.set(key,group);kind=first?'new-period':'alternative';if(first)summary.newPeriods++;else summary.newAlternatives++;
  }
  used.add(target.id);mapped.set(source.id,target.id);summary.destinations.push({...destination,id:target.id,kind,active:target.active!==false});
  const represented=positions.get(target.id)??new Map<string,number>(),requested=new Map<string,number>();positions.set(target.id,represented);
  for(const sourceEntry of desired){const id=sourceEntry.courseId,wanted=Math.min(maxQuantity(id),(requested.get(id)??0)+sourceEntry.quantity),usedQuantity=represented.get(id)??0,amount=Math.max(0,wanted-usedQuantity);requested.set(id,wanted);if(!amount){skip(id,'existing',sourceEntry.quantity,'semester');continue;}entries.push({id:draftId(),courseId:id,status:'planned',location:target.id,quantity:amount});represented.set(id,usedQuantity+amount);summary.plannedAdded++;}
 }
 const wishlistExisting=new Map<string,number>();for(const e of entries)if(e.location==='wishlist'){const id=canonical(e.courseId);wishlistExisting.set(id,(wishlistExisting.get(id)??0)+quantity(e));}
 const seenWishlist=new Set<number>(),wishlistRequested=new Map<string,number>(),wishlistRecognition=new Map<string,number>();
 for(const at of options.wishlist){const e=incoming.sections?.wishlist?.[at];if(!e||!Number.isInteger(at)||seenWishlist.has(at))throw Error('בחירת משאלות לא תקינה');seenWishlist.add(at);const id=canonical(e.courseId),prior=wishlistRequested.get(id)??0,capped=Math.min(quantity(e),maxQuantity(id)-prior),known=recognized.get(id),remaining=wishlistRecognition.get(id)??(options.includeFulfilled?0:known?.quantity??0),covered=Math.min(remaining,capped),eligible=capped-covered,wanted=Math.min(Math.max(0,maxQuantity(id)-(options.includeFulfilled?0:known?.quantity??0)),prior+eligible),existing=wishlistExisting.get(id)??0,amount=Math.max(0,wanted-existing);wishlistRecognition.set(id,remaining-covered);if(covered&&known)skip(id,known.reason,covered,'wishlist');wishlistRequested.set(id,wanted);if(!amount){if(eligible)skip(id,'existing',eligible,'wishlist');continue;}entries.push({id:draftId(),courseId:id,status:'planned',location:'wishlist',quantity:amount});wishlistExisting.set(id,existing+amount);summary.wishlistAdded++;}
 const changed=summary.plannedAdded+summary.wishlistAdded+summary.exemptionsAdded+summary.plannedRemoved>0||semesters.length!==state.semesters.length;
 if(!changed)return {state,summary,changed:false};
 const current=state.currentSemester??(incoming.plan.currentSemester?mapped.get(incoming.plan.currentSemester):null)??null;
 const next=decodeAcademic(JSON.stringify({...state,semesters,entries,currentSemester:current}));
 // Replacing an already identical arrangement is a no-op, including its private
 // record IDs and Undo history. Compare ordered rows within each destination.
 if(next.currentSemester===state.currentSemester&&JSON.stringify(next.semesters)===JSON.stringify(state.semesters)&&next.entries.length===state.entries.length){
  const rows=(values:readonly AcademicEntry[])=>{const groups=new Map<string,string[]>();for(const e of values){const group=groups.get(e.location)??[];group.push(JSON.stringify(Object.fromEntries(Object.entries(e).filter(([key])=>key!=='id'||!replaceablePlanning(e)).sort(([a],[b])=>a.localeCompare(b)))));groups.set(e.location,group);}return groups;},before=rows(state.entries),after=rows(next.entries);
  if(before.size===after.size&&[...before].every(([location,values])=>JSON.stringify(values)===JSON.stringify(after.get(location)))){summary.plannedAdded=0;summary.plannedRemoved=0;summary.removedFrom=[];return {state,summary,changed:false};}
 }
 return {state:next,summary,changed:true};
}
/** Only confirmation assigns fresh IDs. Existing records and their private fields
 * remain byte-for-byte values; a draft never leaks a public source UUID into storage. */
export function materializeShareImport(previous:AcademicState,prepared:PreparedShareImport):AcademicState {
 if(!prepared.changed)return previous;
 const oldTerms=new Set(previous.semesters.map(s=>s.id)),oldEntries=new Set(previous.entries.map(e=>e.id)),mapping=new Map(prepared.state.semesters.filter(s=>!oldTerms.has(s.id)).map(s=>[s.id,newId()]));
 return decodeAcademic(JSON.stringify({...prepared.state,semesters:prepared.state.semesters.map(s=>({...s,id:mapping.get(s.id)??s.id})),entries:prepared.state.entries.map(e=>({...e,id:oldEntries.has(e.id)?e.id:newId(),location:mapping.get(e.location)??e.location})),currentSemester:prepared.state.currentSemester?(mapping.get(prepared.state.currentSemester)??prepared.state.currentSemester):null}));
}
