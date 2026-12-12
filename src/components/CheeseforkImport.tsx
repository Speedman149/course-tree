import {restoreTaskFocus} from '../lib/task-focus';
import {useTaskLayer} from '../lib/task-layers';
import {useTaskNavigation} from '../lib/mobile-task-navigation';
import {useMobileLayout} from '../lib/use-mobile-layout';
import {useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent} from 'react';
import {lockOverlayScroll} from '../lib/overlay-scroll';
import {createPortal} from 'react-dom';
import {Check, Download, ExternalLink, LoaderCircle, X} from 'lucide-react';
import type {AcademicState,Semester} from '../lib/academic';
import PlannerDestinationPicker from './PlannerDestinationPicker';
import {CourseIdentity} from './PlannerCourseCard';
import ImportChangeSummary from './ImportChangeSummary';
const visualStyles=new URL('../planner-visual.css',import.meta.url).href;
import type {CourseIndex} from '../lib/graph';
import {creditTotalFormat, summarizeMarkedCredits} from '../lib/marked-credits';
import {CheeseforkError, matchScheduleCourses, retrieveSchedule, semesterLabel, type ImportDestination, type ImportOutcome, type SharedSchedule} from '../lib/cheesefork';

interface Props {
  courses: CourseIndex;
  addedCourseIds: readonly string[];
  markedCourseIds: ReadonlySet<string>;
  onConfirm: (ids: readonly string[], destination: ImportDestination) => ImportOutcome;
  onClose: () => void;
  returnFocus: HTMLElement | null;
  academicState?:AcademicState; semesters?:Semester[]; currentSemester?:string|null; defaultPlanner?:boolean; onPlanConfirm?:(ids:readonly string[],semesterId:string)=>ImportOutcome;
}
const errors = {
  link: 'הקישור אינו קישור שיתוף תקין של Cheesefork. בדקו שהוא כולל semester ו־uid.',
  unavailable: 'לא ניתן לגשת למערכת המשותפת. ייתכן שנמחקה או שהגישה אליה אינה זמינה. נסו להעתיק קישור שיתוף חדש.',
  network: 'לא הצלחנו להתחבר ל־Cheesefork. בדקו את החיבור ונסו שוב.',
  timeout: 'הטעינה נמשכה זמן רב מדי. אפשר לנסות שוב.',
  limited: 'השירות מגביל כרגע בקשות. המתינו מעט ונסו שוב.',
  format: 'המידע שהתקבל אינו בפורמט הנתמך. לא בוצעו שינויים.',
};

/** Lazy, one-time import. External identifiers are never saved or sent to analytics. */
export default function CheeseforkImport({courses, addedCourseIds, markedCourseIds, onConfirm, onClose, returnFocus,academicState,semesters=[],currentSemester,defaultPlanner=false,onPlanConfirm}: Props) {
  const titleId = useId(), inputId = useId();
  const panel = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const layer=useRef<HTMLDivElement>(null),{covered,style:layerStyle}=useTaskLayer(layer),mobile=useMobileLayout();
  const controller = useRef<AbortController | null>(null), busy = useRef(false), confirmed = useRef(false);
  const [link, setLink] = useState(''), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const [schedule, setSchedule] = useState<SharedSchedule | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [destination, setDestination] = useState<ImportDestination|'planner'>(defaultPlanner?'planner':'tree');
  const [semesterId,setSemesterId]=useState(currentSemester??semesters[0]?.id??'unassigned');
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const [bounds, setBounds] = useState<CSSProperties>({});
  const allowDiscard=()=>!!outcome||!(link||schedule)||window.confirm('יש פרטים שטרם נשמרו. לצאת מהחלונית ולבטל אותם?');
  useTaskNavigation(true,onClose,allowDiscard);
  const preview = useMemo(() => matchScheduleCourses(schedule?.courseIds ?? [], courses), [schedule, courses]);
  const selectedIds = preview.matched.filter(({course}) => selected.has(course.id)).map(({course}) => course.id);
  const credits = summarizeMarkedCredits(courses, selectedIds);
  const semester = schedule ? semesterLabel(schedule.semester).split(' ') : [];
  useLayoutEffect(() => {
    const update = () => {
      const view = window.visualViewport;
      setBounds({top: view?.offsetTop ?? 0, left: view?.offsetLeft ?? 0, width: view?.width ?? innerWidth, height: view?.height ?? innerHeight});
    };
    update();
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    return () => {window.removeEventListener('resize', update); window.visualViewport?.removeEventListener('resize', update); window.visualViewport?.removeEventListener('scroll', update);};
  }, []);
  useLayoutEffect(() => {
    // iOS may resize/pan its visual viewport after the input has already focused.
    if (document.activeElement === input.current) input.current?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }, [bounds]);
  useEffect(() => {
    const releaseScroll = lockOverlayScroll();
    const frame = requestAnimationFrame(() => {input.current?.focus({preventScroll: true}); input.current?.scrollIntoView({block: 'nearest', inline: 'nearest'});});
    return () => {
      controller.current?.abort(); cancelAnimationFrame(frame); releaseScroll();
      restoreTaskFocus(returnFocus);
    };
  }, [returnFocus]);
  useLayoutEffect(() => {
    if (covered||!schedule && !outcome) return;
    panel.current?.querySelector<HTMLElement>('.cheesefork-body')?.scrollTo(0, 0);
    panel.current?.querySelector<HTMLElement>('[data-preview-focus]')?.focus({preventScroll: true});
  }, [schedule, outcome,covered]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {if (!covered&&event.key === 'Escape') {event.preventDefault();if(allowDiscard())onClose();}};
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [onClose,covered,mobile,link,schedule,outcome]);
  useEffect(() => {if (loading) input.current?.focus({preventScroll: true});}, [loading]);

  const retrieve = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true; setLoading(true); setError('');
    const request = new AbortController(); controller.current = request;
    try {
      const result = await retrieveSchedule(link, request.signal);
      if (request.signal.aborted) return;
      setSchedule(result); setLink('');
      setSelected(new Set(matchScheduleCourses(result.courseIds, courses).matched.map(({course}) => course.id)));
    } catch (failure) {
      if (!request.signal.aborted) setError(errors[failure instanceof CheeseforkError ? failure.code : 'network']);
    } finally {if (!request.signal.aborted) {busy.current = false; setLoading(false);}}
  };
  const restart = () => {setSchedule(null); setOutcome(null); setSelected(new Set()); setError(''); setLink(''); confirmed.current = false; requestAnimationFrame(() => input.current?.focus());};
  const confirm = () => {
    if (confirmed.current || !selectedIds.length) return;
    confirmed.current = true;
    try{setOutcome(destination==='planner'&&onPlanConfirm?onPlanConfirm(selectedIds,semesterId):onConfirm(selectedIds,destination==='planner'?'tree':destination));setLink('');setSchedule(null);setSelected(new Set());}catch{confirmed.current=false;setError('לא ניתן לייבא לתכנון: בדקו את האחסון ואת מגבלות התכנון. לא בוצע שינוי.');}
  };
  return createPortal(<div ref={layer} inert={covered||undefined} aria-hidden={covered||undefined} className="modal-overlay cheesefork-overlay" style={{...bounds,...layerStyle}} onPointerDown={event=>{if(event.target===event.currentTarget)event.preventDefault();}}>
    <div ref={panel} className="modal cheesefork-modal nodrag nopan nowheel" role="dialog" aria-modal="true" aria-labelledby={titleId} dir="rtl" onKeyDown={event => {
      if (event.key === 'Escape') {event.preventDefault(); event.stopPropagation();if(allowDiscard())onClose(); return;}
      if (event.key !== 'Tab') return;
      const elements = [...event.currentTarget.querySelectorAll<HTMLElement>('button,input,select,a[href],[tabindex="0"]')].filter(el => !el.hasAttribute('disabled') && el.getClientRects().length > 0);
      const first = elements[0], last = elements.at(-1), active = document.activeElement;
      if (event.shiftKey && (active === first || !elements.includes(active as HTMLElement))) {event.preventDefault(); last?.focus();}
      else if (!event.shiftKey && (active === last || !elements.includes(active as HTMLElement))) {event.preventDefault(); first?.focus();}
    }}>
      <link rel="stylesheet" href={visualStyles} precedence="planner-visual"/><header className="cheesefork-heading"><Download size={21}/><h2 id={titleId}>ייבוא מ־Cheesefork</h2><button className="icon-button" type="button" aria-label="סגירת הייבוא" onClick={()=>{if(allowDiscard())onClose();}}><X size={20}/></button></header>
      <div className="cheesefork-body">
        {outcome ? <div className="cheesefork-success" role="status" tabIndex={-1} data-preview-focus>
          <Check size={28}/><h3>{outcome.pending?'נפתחה בדיקת כפילויות — נדרשת הכרעה לפני השמירה':'הייבוא הושלם'}</h3>{!outcome.pending&&<p>{destination==='planner'?'נוספו לתכנון':'נוספו לעץ'}: {outcome.added} · סומנו: {outcome.marked}</p>}{outcome.unchanged > 0 && <p>{outcome.unchanged} קורסים כבר היו ביעד שבחרתם ונשמרו ללא שינוי.</p>}
          <p>הסימון הוא אישי ואינו מעיד על השלמת קורסים.</p>
        </div> : !schedule ? <>
          <p>ב־Cheesefork פתחו את תפריט שיתוף המערכת, צרו קישור שיתוף והעתיקו אותו לכאן. ייתכן שתידרש שם התחברות כדי ליצור את הקישור.</p>
          <form onSubmit={retrieve} className="cheesefork-form">
            <label htmlFor={inputId}>קישור למערכת משותפת</label>
            <input ref={input} id={inputId} type="url" inputMode="url" dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={512} placeholder="https://cheesefork.cf/?semester=…&uid=…" value={link} onChange={event => {setLink(event.target.value); setError('');}} readOnly={loading} required aria-describedby={`${inputId}-privacy`} aria-invalid={!!error}/>
            <p id={`${inputId}-privacy`} className="cheesefork-note">בלחיצה נשלפת רשימת מספרי הקורסים ישירות מ־Google Firestore של Cheesefork. הקישור ומזהה המשתמש אינם נשמרים ב־BranchQuest. לא נשלפים זמני שיעורים או אירועים אישיים.</p>
            {error && <p role="alert" className="cheesefork-error">{error}</p>}
            <button type="submit" className="cheesefork-primary" disabled={loading || !link.trim()}>{loading ? <><LoaderCircle size={16} className="cheesefork-spinner"/>טוענים את המערכת…</> : <><Download size={16}/>שליפת קורסים</>}</button>
            {loading && <span role="status" className="sr-only">טוענים את המערכת</span>}
          </form>
        </> : <>
          <div className="cheesefork-preview-heading"><h3 tabIndex={-1} data-preview-focus>סמסטר {semester[0]} <bdi dir="ltr">{semester[1]}</bdi></h3><button type="button" onClick={restart}>קישור אחר</button></div>
          <p className="cheesefork-note">השמות והנק״ז מוצגים מהמאגר של BranchQuest. הייבוא אינו משנה את שנת הקטלוג או את המסננים שלכם.</p>
          {!schedule.courseIds.length && <p role="status" className="cheesefork-empty">לא נמצאו קורסים במערכת המשותפת. לא בוצעו שינויים.</p>}
          {preview.matched.length > 0 && <>
            <div className="cheesefork-select-actions"><span>{preview.matched.length} קורסים זוהו</span><button type="button" onClick={() => setSelected(new Set(preview.matched.map(({course}) => course.id)))}>בחירת הכול</button><button type="button" onClick={() => setSelected(new Set())}>ניקוי בחירה</button></div>
            <ImportChangeSummary added={selectedIds.length} skipped={preview.unknown.length} addedLabel="נבחרו לייבוא"/><div className="cheesefork-courses visual-import-courses" role="group" aria-label="בחירת קורסים לייבוא">{preview.matched.map(({course, sourceIds}) => <label className={`cheesefork-course ${selected.has(course.id)?'is-selected':''}`} key={course.id}>
              <input type="checkbox" checked={selected.has(course.id)} aria-label={`ייבוא ${course.id}`} onChange={event => {const checked = event.target.checked; setSelected(previous => {const next = new Set(previous); if (checked) next.add(course.id); else next.delete(course.id); return next;});}}/>
              <CourseIdentity course={course} courseId={course.id}><small>{sourceIds.some(id => id !== course.id) && <> · מספר בקישור: <bdi>{sourceIds.filter(id => id !== course.id).join(', ')}</bdi></>}</small>{(addedCourseIds.includes(course.id) || markedCourseIds.has(course.id)) && <small className="cheesefork-existing">{[addedCourseIds.includes(course.id) && 'כבר בעץ', markedCourseIds.has(course.id) && 'כבר מסומן'].filter(Boolean).join(' · ')}</small>}</CourseIdentity>
              <span className="cheesefork-course-credits">{typeof course.credits === 'number' && Number.isFinite(course.credits) && course.credits >= 0 ? <><bdi>{creditTotalFormat.format(course.credits)}</bdi> נק״ז</> : 'נק״ז לא ידוע'}</span>
            </label>)}</div>
          </>}
          {preview.unknown.length > 0 && <div className="cheesefork-unknown" role="status"><strong>{preview.unknown.length} קורסים לא נמצאו במאגר וידולגו</strong><p>{preview.unknown.map(id => <bdi key={id}>{id} </bdi>)}</p><p>לא ייווצרו עבורם קורסים או קשרים חדשים.</p></div>}
          {preview.matched.length > 0 && <fieldset className="cheesefork-destinations"><legend>לאן לייבא?</legend>{onPlanConfirm&&<><label><input type="radio" name="cheesefork-destination" value="planner" checked={destination==='planner'} onChange={()=>setDestination('planner')}/>הוספה לתכנון (ללא אישור השלמה)</label>{destination==='planner'&&<PlannerDestinationPicker state={academicState??{version:2,semesters,currentSemester:currentSemester??null,entries:[],legacyMigrated:true}} index={courses} independent={['unassigned']} value={semesterId} onChange={setSemesterId} label="סמסטר יעד לייבוא" action="ייבוא לכאן"/>}</>}{([['tree', 'הוספה לעץ הקורסים'], ['marked', 'הוספה לרשימת המסומנים'], ['both', 'הוספה לשניהם']] as const).map(([value, label]) => <label key={value}><input type="radio" name="cheesefork-destination" value={value} checked={destination === value} onChange={() => setDestination(value)}/>{label}</label>)}<p className="cheesefork-note">הוספה למסומנים יוצרת סימון אישי בלבד, לא אישור שהקורסים הושלמו. כמויות של קורסים חוזרים שכבר סומנו יישמרו.</p></fieldset>}
        </>}
      </div>
      {error&&schedule&&<p role="alert" className="cheesefork-error">{error}</p>}<footer className="cheesefork-footer">
        {schedule && preview.matched.length > 0 && <div className="cheesefork-total" aria-live="polite"><strong>{selectedIds.length} קורסים נבחרו · {credits.missingCreditCount ? 'נק״ז ידוע' : 'סה״כ נק״ז'}: <bdi>{creditTotalFormat.format(credits.knownCredits)}</bdi></strong>{credits.missingCreditCount > 0 && <span>ל־{credits.missingCreditCount} קורסים חסר נתון נק״ז</span>}<small>כל קורס נספר פעם אחת בתצוגה המקדימה.</small></div>}
        <div className="cheesefork-footer-actions">{outcome ? <><button type="button" className="cheesefork-primary" onClick={()=>{if(allowDiscard())onClose();}}>סיום</button><button type="button" onClick={restart}>ייבוא נוסף</button></> : <><button type="button" onClick={()=>{if(allowDiscard())onClose();}}>ביטול</button>{schedule && preview.matched.length > 0 && <button type="button" className="cheesefork-primary" disabled={!selectedIds.length} onClick={confirm}><Check size={16}/>אישור הייבוא</button>}</>}</div>
        <p className="cheesefork-attribution">ייבוא חד־פעמי מ־<a href="https://cheesefork.cf/" target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Cheesefork <ExternalLink size={11}/></a>, פרויקט עצמאי נפרד. אין סנכרון אוטומטי.</p>
      </footer>
    </div>
  </div>, document.body);
}
