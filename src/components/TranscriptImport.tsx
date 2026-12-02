import {useEffect,useMemo,useRef,useState} from 'react';
import {Check,FileUp,LoaderCircle} from 'lucide-react';
import type {CourseIndex} from '../lib/graph';
import type {MarkedCoursesState} from '../lib/marked-courses';
import {transcriptChoices,type TranscriptChoice,type TranscriptResult} from '../lib/transcript';
import {readTranscript,TranscriptError} from '../lib/transcript-pdf';
import ImportDialog from './ImportDialog';
const labels={passed:'עבר',exemption:'פטור עם ניקוד',failed:'נכשל','zero-exemption':'פטור ללא ניקוד',review:'לבדיקה ידנית'};
export default function TranscriptImport({courses,markings,onConfirm,onClose}:{courses:CourseIndex;markings:MarkedCoursesState;onConfirm:(choices:TranscriptChoice[],selected:ReadonlySet<string>)=>{added:number;updated:number};onClose:()=>void}){
 const [result,setResult]=useState<TranscriptResult|null>(null),[selected,setSelected]=useState<Set<string>>(new Set()),[loading,setLoading]=useState(false),[progress,setProgress]=useState(''),[error,setError]=useState(''),[outcome,setOutcome]=useState<{added:number;updated:number}|null>(null),[acknowledged,setAcknowledged]=useState(false);
 const controller=useRef<AbortController|null>(null),busy=useRef(false),confirmed=useRef(false),input=useRef<HTMLInputElement>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 const choices=useMemo(()=>result?transcriptChoices(result,courses,markings):[],[result,courses,markings]);
 const chosen=choices.filter(c=>selected.has(c.key)&&!c.disabled), additions=chosen.filter(c=>!c.existing).length;
 const risky=chosen.some(c=>c.conflict||!c.records.some(r=>r.completion==='passed'||r.completion==='exemption'));
 const selectedRecords=chosen.flatMap(c=>c.records.filter(r=>r.completion==='passed'||r.completion==='exemption').slice(0,c.quantity));
 const transcriptCredits=selectedRecords.reduce((n,r)=>n+(r.credits??0),0),catalogCredits=chosen.reduce((n,c)=>n+(courses.get(c.courseId!)?.credits??0)*c.quantity,0);
 const load=async(file?:File)=>{
  if(!file||busy.current)return;busy.current=true;setLoading(true);setError('');setResult(null);setSelected(new Set());setAcknowledged(false);
  const request=new AbortController();controller.current=request;
  try{const result=await readTranscript(file,request.signal,(p,total)=>setProgress(`עמוד ${p} מתוך ${total}`));if(!request.signal.aborted){setResult(result);setSelected(new Set(transcriptChoices(result,courses,markings).filter(c=>c.defaultSelected).map(c=>c.key)));}}
  catch(error){if(!request.signal.aborted)setError(error instanceof TranscriptError?error.message:'לא ניתן לעבד את הקובץ. נסו תדפיס רשמי אחר.');}
  finally{if(!request.signal.aborted){busy.current=false;setLoading(false);}if(input.current)input.current.value='';}
 };
 return <ImportDialog title="ייבוא גיליון ציונים" onClose={onClose} footer={<>
 {result&&<div className="cheesefork-total" aria-live="polite"><strong>{result.records.length} רשומות · {chosen.length} קורסים נבחרו · {additions} קורסים חדשים</strong><small>{choices.filter(c=>c.existing).length} כבר מסומנים · נק״ז בגיליון למופעים שהושלמו: {transcriptCredits} · נק״ז קטלוג לבחירה: {catalogCredits}{chosen.some(c=>courses.get(c.courseId!)?.credits===undefined)&&' (חלקי)'}</small><small>ברשימת המסומנים הקרדיט מחושב לפי הקטלוג. ייתכנו הבדלים מהגיליון.</small></div>}
 <div className="cheesefork-footer-actions"><button type="button" onClick={onClose}>{outcome?'סיום':'ביטול'}</button>{result&&<button type="button" className="cheesefork-primary" disabled={!chosen.length||(risky&&!acknowledged)} onClick={()=>{if(confirmed.current)return;confirmed.current=true;setOutcome(onConfirm(choices,selected));setResult(null);setSelected(new Set());}}><Check size={16}/>אישור והוספה למסומנים</button>}</div></>}>
 {outcome?<div className="cheesefork-success" role="status"><Check size={28}/><h3>{outcome.added} קורסים נוספו לרשימת המסומנים.</h3>{outcome.updated>0&&<p>עודכנו כמויות ב־{outcome.updated} קורסים חוזרים.</p>}</div>:<>
 <p>העלו גיליון ציונים רשמי של הטכניון בעברית או באנגלית, והקורסים שעברתם יזוהו באופן אוטומטי ויתווספו לרשימת המסומנים לאחר אישורכם.</p>
 <p className="cheesefork-note">הקובץ מעובד באופן מקומי בדפדפן שלכם ואינו נשלח לשרת. גיליון הציונים והמידע האישי שלכם אינם נשמרים באתר. רק מספרי הקורסים והכמויות שתאשרו נשמרים בהתקדמות בדפדפן.</p>
 {!result&&<div className="transcript-upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void load(e.dataTransfer.files[0]);}}><input ref={input} className="sr-only" tabIndex={-1} type="file" accept="application/pdf,.pdf" aria-label="בחירת גיליון ציונים PDF" disabled={loading} onChange={e=>void load(e.target.files?.[0])}/><button className="cheesefork-primary" type="button" disabled={loading} onClick={()=>input.current?.click()}>{loading?<LoaderCircle size={16} className="cheesefork-spinner"/>:<FileUp size={16}/>}בחירת קובץ PDF</button><p>עד 20MB ו־200 עמודים · ניתן גם לגרור קובץ לכאן</p></div>}
 {loading&&<p role="status">מעבדים את הגיליון… {progress}</p>}{error&&<p className="cheesefork-error" role="alert">{error}</p>}
 {result&&<><div className="cheesefork-select-actions"><button onClick={()=>setSelected(new Set(choices.filter(c=>!c.disabled).map(c=>c.key)))}>בחר הכל</button><button onClick={()=>setSelected(new Set())}>בטל בחירה</button><button onClick={()=>setSelected(new Set(choices.filter(c=>c.defaultSelected).map(c=>c.key)))}>בחר קורסים שעברתי</button></div>
 {result.warnings.map((warning,n)=><p role="status" className="cheesefork-unknown" key={n}>{warning}</p>)}
 <p className="cheesefork-note">סף מעבר: {result.passingGrade}. פטורים ללא ניקוד מוצגים בנפרד ואינם ניתנים לייבוא, כדי שלא יתווספו להם נקודות קטלוג שגויות. ציונים נשמרים בזיכרון התצוגה בלבד.</p>
 <div className="cheesefork-courses" role="group" aria-label="קורסים בגיליון">{choices.map(c=><label className="cheesefork-course transcript-course" key={c.key}><input type="checkbox" aria-label={`ייבוא ${c.courseId??c.records[0].sourceId}`} disabled={c.disabled} checked={selected.has(c.key)} onChange={e=>{const checked=e.target.checked;setAcknowledged(false);setSelected(prev=>{const next=new Set(prev);if(checked)next.add(c.key);else next.delete(c.key);return next;});}}/><span><strong>{courses.get(c.courseId??'')?.name??c.records[0].name}</strong><small><bdi>{c.courseId??c.records[0].sourceId}</bdi> · {c.reason}{c.quantity>1&&` · ${c.quantity} מופעים`}</small>{c.records.map((r,n)=><small key={n}><bdi>{r.sourceId}</bdi> · {labels[r.completion]} · ציון: <bdi>{r.grade||'חסר'}</bdi> · נק״ז בגיליון: {r.credits??'לא ידוע'}{r.semester&&<> · <bdi>{r.semester}</bdi></>}</small>)}</span><span className="cheesefork-course-credits">קטלוג: {courses.get(c.courseId??'')?.credits??'—'} נק״ז</span></label>)}</div>
 {risky&&<label className="transcript-ack"><input type="checkbox" checked={acknowledged} onChange={e=>setAcknowledged(e.target.checked)}/>אני מאשר/ת סימון קורסים שנכשלו או דורשים בדיקה. הסימון עשוי לגרום להצגת קדמים כמסופקים גם ללא השלמה אקדמית.</label>}
 </>}
 </>}
 </ImportDialog>;
}
