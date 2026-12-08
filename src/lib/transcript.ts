import type {CourseIndex} from './graph';
import {resolveCourseId} from './graph';
import {markedQuantity, repeatRule} from './repeatable-courses';
import {setCourseMarked, setMarkedQuantity, type MarkedCoursesState} from './marked-courses';

export interface TranscriptItem {str: string; x: number; y: number; width: number; height: number}
export interface TranscriptPage {items: TranscriptItem[]; width: number; number: number; unreadable?: boolean}
export type Completion = 'passed' | 'exemption' | 'zero-exemption' | 'failed' | 'review';
export interface TranscriptRecord {
  sourceId: string; name: string; credits: number | null; grade: string; numericGrade: number | null;
  semester: string; completion: Completion; page: number;
}
export interface TranscriptResult {records: TranscriptRecord[]; warnings: string[]; pages: number; passingGrade: number}
export const cleanText = (text: string) => text.normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
const successful = (record: TranscriptRecord) => record.completion === 'passed' || record.completion === 'exemption';
export function classifyGrade(raw: string, credits: number | null, threshold = 55): {completion: Completion; numericGrade: number | null} {
  const text = cleanText(raw).toLowerCase();
  const number = text.match(/^(?:(\d{1,3}(?:\.\d+)?)\s*(?:exemption|פטור)?|(?:exemption|פטור)\s*(\d{1,3}(?:\.\d+)?))$/);
  const numericGrade = number ? Number(number[1] ?? number[2]) : null;
  const result = (completion: Completion) => ({completion, numericGrade});
  if (/^(?:exemption without (?:points|credits)|פטור ללא (?:ניקוד|נקודות)|p-)$/i.test(text)) return result(credits === 0 ? 'zero-exemption' : 'review');
  if (/^(?:exemption|פטור)$/i.test(text) && credits !== null) return result(credits > 0 ? 'exemption' : 'zero-exemption');
  if (numericGrade !== null && numericGrade <= 100) {
    if (/exemption|פטור/.test(text) && credits !== null) return result(credits > 0 ? 'exemption' : 'zero-exemption');
    if (numericGrade < threshold) return result('failed');
    return result(credits !== null && credits > 0 ? /exemption|פטור/.test(text) ? 'exemption' : 'passed' : 'review');
  }
  if (/^(?:exemption with (?:points|credits)|פטור עם (?:ניקוד|נקודות)|p\+)$/i.test(text)) return result(credits !== null && credits > 0 ? 'exemption' : 'review');
  if (/^(?:pass|passed|עובר|עבר)$/i.test(text)) return result(credits !== null && credits > 0 ? 'passed' : 'review');
  return result('review');
}
export function normalizedSemester(text: string): string {
  const years = text.match(/\b(\d{4})\s*[-–/]\s*(\d{4})\b/);
  const season = /winter|חורף/i.test(text) ? 'winter' : /spring|אביב/i.test(text) ? 'spring' : /summer|קיץ/i.test(text) ? 'summer' : '';
  return years && season ? `${years[1]}-${years[2]} ${season}` : '';
}
type Columns = {subject: number; credits: number; grade: number; semester: number; rtl: boolean; y: number};
const headerLabels = {subject: /^(?:subject|מקצוע)$/i, credits: /^(?:credits|ניקוד)$/i, grade: /^(?:grade|ציון)$/i, semester: /^(?:semester|סמסטר)$/i};
const center = (item: TranscriptItem) => item.x + item.width / 2;
function headers(items: TranscriptItem[], width: number): Columns[] {
  const found: Columns[] = [];
  for (const subject of items.filter(i => headerLabels.subject.test(i.str))) {
    const cells = Object.fromEntries(Object.entries(headerLabels).map(([key, pattern]) => [key, items.find(i => pattern.test(i.str) && Math.abs(i.y-subject.y) <= Math.max(3, subject.height / 2))]));
    if (Object.values(cells).every(Boolean)) found.push({subject:center(subject)/width, credits:center(cells.credits!)/width, grade:center(cells.grade!)/width, semester:center(cells.semester!)/width, rtl:center(subject)>center(cells.credits!), y:subject.y});
  }
  return found.sort((a,b)=>b.y-a.y);
}
function column(item: TranscriptItem, c: Columns, width: number): keyof typeof headerLabels {
  const x = center(item)/width, gap = Math.abs(c.credits-c.grade)/2;
  if (c.rtl ? x>c.credits+gap : x<c.credits-gap) return 'subject';
  return (['credits','grade','semester'] as const).reduce((best,key)=>Math.abs(x-c[key])<Math.abs(x-c[best])?key:best,'credits');
}
/** Reconstruct each table from its own headers; coordinates are relative to page width.
 * Grade cells never borrow from an adjacent course's row. Missing/overlapping cells require review.
 */
export function parseTranscriptPages(pages: readonly TranscriptPage[]): TranscriptResult {
  const records: TranscriptRecord[] = [], warnings: string[] = [];
  let previous: Columns | undefined;
  const thresholds = new Set<number>();
  for (const page of pages) {
    const lines = new Map<number,string[]>();
    for (const item of page.items) {const y=Math.round(item.y/3)*3; const row=lines.get(y)??[];row.push(cleanText(item.str));lines.set(y,row);}
    for (const line of lines.values()) {
      const text=line.join(' '), match=text.match(/(?:minimum passing grade(?: is)?|passing grade(?: is)?|ציון מעבר מינימלי הוא)\s*[:=]?\s*(\d{2})/i);
      if(match)thresholds.add(Number(match[1]));
    }
  }
  const passingGrade=thresholds.size===1?[...thresholds][0]:55;
  if(thresholds.size>1) warnings.push('ספי המעבר במסמך סותרים. יש לבדוק ידנית את הסיווגים.');
  const seen = new Set<string>();
  for (const page of pages) {
    if(page.unreadable){warnings.push(`עמוד ${page.number} לא ניתן לקריאה; ייתכן שחסרים קורסים.`);continue;}
    const unique=new Map<string,TranscriptItem>();
    for(const i of page.items){const str=cleanText(i.str);if(str)unique.set(JSON.stringify([str,Math.round(i.x*10),Math.round(i.y*10)]),{...i,str});}
    const items=[...unique.values()], tables=headers(items,page.width);
    if(!items.length)warnings.push(`עמוד ${page.number} ללא שכבת טקסט קריאה; ייתכן שמכיל מידע סרוק שלא יובא.`);
    const ids=items.filter(i=>/^\d{6,8}$/.test(i.str));
    let parsed=0, suspicious=0;
    const anchors=ids.flatMap(item=>{
      const c=tables.filter(c=>c.y>item.y+2).at(-1)??(!tables.length?previous:undefined);
      return c&&column(item,c,page.width)==='subject'?[{item,c}]:[];
    }).sort((a,b)=>b.item.y-a.item.y);
    // A row split at a page boundary can be completed only by a unique aligned
    // credits/grade pair before the next course number. Never guess from loose text.
    const pending=records.at(-1), continued=tables[0]??previous;
    if(pending && pending.page===page.number-1 && pending.completion==='review' && (!pending.grade||pending.credits===null) && continued){
      const firstY=anchors[0]?.item.y??-Infinity;
      const prefix=items.filter(i=>i.y>firstY+3&&(!tables.length||i.y<continued.y-3));
      const creditItems=prefix.filter(i=>column(i,continued,page.width)==='credits'&&/^\d{1,2}(?:\.\d{1,2})?$/.test(i.str));
      const pairs=creditItems.flatMap(credit=>{const gradeItems=prefix.filter(i=>column(i,continued,page.width)==='grade'&&Math.abs(i.y-credit.y)<Math.max(3,credit.height/2));return gradeItems.length?[{credit,grade:gradeItems.sort((a,b)=>a.x-b.x).map(i=>i.str).join(' ')}]:[];});
      if(pairs.length===1){const {credit,grade}=pairs[0],credits=Number(credit.str),semester=normalizedSemester(prefix.filter(i=>column(i,continued,page.width)==='semester'&&Math.abs(i.y-credit.y)<Math.max(3,credit.height/2)).map(i=>i.str).join(' '));
        if((pending.credits===null||pending.credits===credits)&&(!pending.grade||pending.grade===grade)&&semester){pending.credits=credits;pending.grade=grade;pending.semester=semester;Object.assign(pending,classifyGrade(grade,credits,passingGrade));warnings.push(`שורה מעמוד ${pending.page} הושלמה בעמוד ${page.number}; בדקו את הפרטים בתצוגה המקדימה.`);}
      }
    }
    for(let n=0;n<anchors.length;n++){
      const {item,c}=anchors[n], h=Math.max(item.height,8);
      const above=n? (anchors[n-1].item.y+item.y)/2:item.y+h*1.6;
      const below=n+1<anchors.length?(item.y+anchors[n+1].item.y)/2:item.y-h*1.6;
      const row=items.filter(i=>i.y<Math.min(above,c.y-2)&&i.y>below&&Math.abs(i.y-item.y)<h*1.7);
      const cell=(key:keyof typeof headerLabels)=>row.filter(i=>column(i,c,page.width)===key&&i!==item).sort((a,b)=>b.y-a.y||(c.rtl?b.x-a.x:a.x-b.x)).map(i=>i.str).join(' ');
      const creditText=cell('credits'), grade=cell('grade'), name=cell('subject'), semester=normalizedSemester(cell('semester'));
      if(!name && !grade && !creditText)continue;
      if(!/^\d{1,2}(?:\.\d{1,2})?$/.test(creditText)||!grade){suspicious++;}
      const credits=/^\d{1,2}(?:\.\d{1,2})?$/.test(creditText)?Number(creditText):null;
      // An identifier alone is not a course: demand an academic table cell as context.
      if(!creditText&&!grade&&!name)continue;
      const status=classifyGrade(grade,credits,passingGrade);
      if(thresholds.size>1)status.completion='review';
      const record:TranscriptRecord={sourceId:item.str,name:name.slice(0,300),credits,grade:grade.slice(0,150),semester,...status,page:page.number};
      const key=JSON.stringify([record.sourceId,credits,record.grade.toLowerCase(),semester]);
      if(!seen.has(key)){seen.add(key);records.push(record);}
      parsed++;
    }
    if(tables.length)previous=tables.at(-1);
    if(suspicious)warnings.push(`עמוד ${page.number}: ${suspicious} שורות חלקיות דורשות בדיקה ידנית.`);
    if(!parsed&&tables.length)warnings.push(`עמוד ${page.number}: זוהתה כותרת טבלה אך לא נקראו קורסים.`);
    if(ids.length&&!parsed&&!tables.length)warnings.push(`עמוד ${page.number}: נמצאו מספרים אפשריים לקורסים אך לא זוהו שורות בטבלה. בדקו אם חסרים קורסים.`);
  }
  return {records,warnings,pages:pages.length,passingGrade};
}
export interface TranscriptChoice {key:string; courseId:string|null; records:TranscriptRecord[]; defaultSelected:boolean; disabled:boolean; reason:string; quantity:number; existing:number; conflict:boolean}
export function transcriptChoices(result:TranscriptResult,index:CourseIndex,marked:MarkedCoursesState):TranscriptChoice[]{
 const groups=new Map<string,TranscriptRecord[]>();
 for(const record of result.records){const id=resolveCourseId(record.sourceId,index),key=id??`unknown:${record.sourceId}`;const rows=groups.get(key)??[];rows.push(record);groups.set(key,rows);}
 return [...groups].map(([key,records])=>{
  const course=index.get(key), passed=records.filter(successful), repeat=repeatRule(course);
  // Several grades for the same term are attempts, not independently documented sports occurrences.
  const terms=new Set(passed.map(r=>r.semester));
  const conflict=new Set(passed.map(r=>r.credits)).size>1 || (!!repeat&&passed.length>1&&(terms.size!==passed.length||terms.has('')));
  const quantity=repeat?Math.min(passed.length||1,repeat.maxCountedOccurrences):1;
  const existing=course&&marked.ids.has(key)?markedQuantity(course,marked.quantities):0;
  const zero=records.every(r=>r.completion==='zero-exemption'||r.credits===0);
  const disabled=!course||zero;
  return {key,courseId:course?.id??null,records,quantity,existing,conflict,disabled,
   defaultSelected:!disabled&&!conflict&&passed.length>0&&existing<quantity,
   reason:!course?'לא נמצא במאגר':zero?'פטור ללא נק״ז: רשימת המסומנים אינה תומכת בזיכוי אפס':conflict?'ניסיונות סותרים — נדרשת בדיקה':existing>=quantity?'כבר מסומן':passed.length?'הושלם':records.some(r=>r.completion==='failed')?'נכשל — סימון ישפיע על חישוב הקדמים':'סטטוס לא מוכר — נדרשת בדיקה'};
 });
}
/** Persist only canonical IDs and bounded quantities. Reimport reconciles to max, never increments. */
export function applyTranscriptSelection(state:MarkedCoursesState, choices:readonly TranscriptChoice[], selected:ReadonlySet<string>, index:CourseIndex){
 let next=state,added=0,updated=0;
 for(const choice of choices){if(!selected.has(choice.key)||choice.disabled||!choice.courseId||!index.has(choice.courseId))continue;
  const id=choice.courseId,exists=next.ids.has(id),old=exists?markedQuantity(index.get(id),next.quantities):0;
  next=setCourseMarked(next,id,true);
  if(!exists)added++;
  if(choice.quantity>old){next=setMarkedQuantity(next,index.get(id),choice.quantity);if(exists)updated++;}
 }
 return {state:next,added,updated};
}
