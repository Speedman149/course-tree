import ThemeToggle from './ThemeToggle';
import type {MouseEvent} from 'react';
import {navigateApp} from '../lib/navigation';
import {validCourseNumber} from '../lib/feedback';
import {ArrowLeft, ArrowRight, BookOpen, Bug, Check, ChevronLeft, Database, ExternalLink, GitBranch, Layers, ListPlus, LoaderCircle, Menu, Minus, RotateCcw, Search, ShieldCheck, SlidersHorizontal} from 'lucide-react';
import AppHeader from './AppHeader';
import AddedCoursesSummary from './AddedCoursesSummary';
import FooterInformation from './FooterInformation';
import PrerequisiteHighlightToggle from './PrerequisiteHighlightToggle';
import type {AppRoute} from '../lib/navigation';

/** Shared visible copy for pre-rendering and the existing public About screen. */
export function AboutContent() {
  return <><span className="eyebrow">BRANCHQUEST</span><h1>אודות / About</h1>
    <p>BranchQuest הוא עץ קורסים לסטודנטים בטכניון. אפשר לחקור דרישות קדם וקורסי המשך, להציג מסלולים לפי פקולטה או קטלוג תואר, ולארגן רשימת קורסים מסומנים לתכנון אישי.</p>
    <nav className="about-topics" aria-label="נושאים במדריך"><a href="#course-tree">עץ הקדמים</a><a href="#catalogs">תכנון תואר</a><a href="#credits">נקודות זכות</a><a href="#imports">ייבוא קורסים</a><a href="#how-to">איך מתחילים?</a><a href="#privacy">פרטיות</a></nav>
    <section id="course-tree"><h2>דרישות קדם ומפת קורסים בטכניון</h2>
    <p>עץ קדמים מציג אילו מקצועות נדרשים לפני קורס ואילו קורסים אפשר לחקור בהמשך. בחיפוש אפשר להזין שם בעברית, מספר קורס או מספר ישן המזוהה במאגר. כל קורס שהוספתם הוא נקודת התחלה במפה, ואפשר להוסיף קורסים נוספים בלי להחליף את הקודמים.</p>
    <p>לחיצה על + פותחת קורסי המשך. חלונית המידע של הקורס מציגה מקצועות קדם, דרישות משולבות וחלופות, ואפשר לפתוח ממנה קדמים לצורך חקירה לאחור. קדם חזק ומקצוע צמוד מסומנים בנפרד. הכפתורים ״עוד שכבה״ ו״פחות שכבה״ משנים את עומק החקירה; אפשר גם לסגור ענף מסוים בלי לאבד קורסים המשותפים לענפים אחרים.</p>
    <p>גרף הקדמים אינו בדיקת זכאות לרישום. קשר אחד במפה עשוי להיות רק חלק מדרישת הקדם, וייתכנו דרישות נוספות, ציוני סף או חלופות. קישורי המידע הרשמיים בכרטיסי הקורסים מאפשרים לבדוק את המקור.</p></section>
    <section id="catalogs"><h2>קטלוג קורסים ותכנון תואר בטכניון</h2>
    <p>סינון לפי פקולטה מציג קורסים לפי היחידה המציעה אותם. בחירת קטלוג תואר מצמצמת את קורסי ההמשך והחיפוש לרשימות ולכללים הידועים במסלול ובשנת הקטלוג שנבחרו. הקדמים הפתוחים נשארים זמינים גם מחוץ לסינון.</p>
    <p>בפרטי הקטלוג אפשר לעיין בקורסי חובה, רשימות בחירה ותנאי התכנית. האפשרות ״הוסף קורסי חובה לעץ״ מציגה אישור לפני הוספת הקורסים המחייבים במפורש. היא אינה מוסיפה את כל החלופות בקבוצת בחירה ואינה מסמנת קורסים כהושלמו. יש תכניות שיובאו רק חלקית; רמת הכיסוי והמידע החסר מוצגים בבחירה.</p></section>
    <section id="credits"><h2>סימון קורסים וחישוב נקודות זכות</h2>
    <p>רשימת המסומנים נפרדת מהקורסים שהוספתם לעץ. היא מרכזת את הבחירה האישית שלכם ומחשבת נקודות זכות לפי נתוני הקורסים במאגר; אפשר לשנות כמויות במקצועות חוזרים נתמכים, כגון חינוך גופני. נק״ז חסר מסומן כחסר ואינו מקבל ערך משוער.</p>
    <p>אפשר להפעיל הדגשת קורסים שכל הקדמים הרגילים שלהם מסומנים. ההדגשה מסתמכת על הסימונים שלכם ועל כללי הקדם הזמינים, לרבות דרישות AND/OR. סימון אישי אינו אישור שהקורס הושלם, וסכום הנקודות אינו בדיקת עמידה בדרישות התואר.</p></section>
    <section id="imports"><h2>ייבוא קורסים מ־Cheesefork ומגיליון ציונים</h2>
    <p>בתפריט ״קורסים שהוספתי״ נמצאות שתי אפשרויות ייבוא. קישור שיתוף של Cheesefork מאפשר לעיין בקורסי המערכת ולבחור אם להוסיף אותם לעץ, למסומנים או לשניהם. הייבוא הוא חד־פעמי ואינו מסנכרן את המערכת אוטומטית.</p>
    <p>ייבוא גיליון ציונים תומך בתדפיס PDF רשמי של הטכניון בעברית או באנגלית עם שכבת טקסט. העיבוד נעשה מקומית בדפדפן, ומוצגת תצוגה מקדימה לפני האישור. אפשר לייבא למסומנים האישיים, או לבחור במפורש שמירה כהתקדמות אקדמית משותפת לעץ ולתכנון התואר. במצב האקדמי נשמרים גם סמסטרים, פטורים עם או ללא ניקוד וניסיונות שנכשלו. כישלון ומצב לא מוכר אינם נחשבים להשלמה; רשומה לא ודאית דורשת בדיקה. ברשימת המסומנים האישית פטור ללא ניקוד אינו מיובא, כדי שלא יתווספו נקודות קטלוג שגויות.</p></section>
    <section id="how-to"><h2>איך מתחילים לתכנן קורסים?</h2><ol>
      <li>חפשו קורס לפי שם או מספר והוסיפו אותו למפה. אפשר להתחיל מכמה קורסים.</li>
      <li>פתחו קדמים וקורסי המשך כדי להבין את הקשרים, ובדקו את החלופות בחלונית הקורס.</li>
      <li>בחרו פקולטה וקטלוג תואר לפי הצורך; שימו לב לאזהרות כיסוי ולתנאי הבחירה.</li>
      <li>ארגנו את רשימת המסומנים, בדקו את סיכום הנקודות ואמתו את התכנית מול המקורות הרשמיים.</li>
    </ol><p>המפה, המסננים והסימונים נשמרים בדפדפן. האתר תומך בנייד ובמחשב ובמצב כהה או בהיר. <a href="/">פתחו את עץ הקורסים</a> כדי להמשיך לחקור; אם מצאתם טעות, אפשר <a href="/feedback">לשלוח דיווח עם מספר הקורס</a>.</p></section>
    <p>תכנון לפי סמסטרים זמין ב־<a href="/planner">תכנון התואר</a>, עם מצב אקדמי משותף לעץ הקדמים. הממשק נוצר בהשראת PlanIt; <a href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener noreferrer">ייחוס ורישיונות</a>.</p>
    <section id="english" lang="en" dir="ltr"><h2>Using BranchQuest</h2><p lang="en" dir="ltr">BranchQuest is an independent Technion course tree and course planner. Explore Technion prerequisites and degree catalogs, and organize a personal marked-course list. This degree planner does not certify graduation eligibility.</p></section>
    <p>האתר הוא פרויקט סטודנטיאלי עצמאי, אינו מסונף לטכניון ואינו מאושר על ידיו. לפני רישום לקורסים או בדיקת דרישות תואר, יש לבדוק את המקורות הרשמיים והתקנון החל עליכם.</p>
    <section id="privacy" aria-labelledby="privacy-title"><h2 id="privacy-title">מדיניות פרטיות</h2>
    <p>ההתקדמות, הקורסים שהוספתם והסימונים האישיים נשמרים בדפדפן שלכם. הם אינם נכללים במשוב. האתר מתארח ב־Vercel ומשתמש ב־Vercel Analytics למדידת שימוש כללית; כתובות הנשלחות למדידה אינן כוללות שאילתות או פרטי משוב.</p>
    <p>ייבוא גיליון ציונים מעבד את ה־PDF מקומית בדפדפן בלבד. הקובץ, הטקסט, השם, מספר הזהות והציונים אינם נשלחים לשרת או למדידה. הקובץ ופרטים מזהים אינם נשמרים. הנתונים הזמניים משתחררים בסיום העיבוד או בסגירת התצוגה. בייבוא למסומנים נשמרים רק מספרי קורסים וכמויות שאישרתם. בבחירה מפורשת של התקדמות אקדמית נשמרים מקומית גם סמסטרים, מצבי השלמה או ניסיון ונק״ז, וכן ציונים מספריים זמינים — במכשיר בלבד וללא פרטים מזהים. קישור שיתוף תכנון כולל רק סידור סמסטרים וקורסים, ללא ציונים, מצבי השלמה פרטיים או רשימות עצמאיות; גיבוי אקדמי אישי כולל גם היסטוריה וציונים ויש לשמור אותו באופן פרטי. אין עיבוד OCR או סנכרון מתמשך.</p>
    <p>ייבוא מ־Cheesefork הוא פעולה חד־פעמית לבחירתכם. רק בלחיצה על שליפת קורסים הדפדפן פונה ל־Google Firestore של Cheesefork באמצעות מזהה המשתמש והסמסטר שבקישור השיתוף, ומבקש רק את רשימת מספרי הקורסים. הקישור והמזהה אינם נשמרים ב־BranchQuest, אינם נשלחים לשרת האתר או למדידה, ונמחקים מזיכרון הטופס בסגירתו. כמו בכל פנייה לשירות חיצוני, Google מקבלת פרטי חיבור כגון כתובת רשת. רק קורסים שתאשרו להוסיף או לסמן נשמרים בהתקדמות המקומית; אין סנכרון מתמשך.</p>
    <p>בשליחת משוב מועברים לשרת האתר התוכן שהזנתם, מספר קורס ואימייל אם בחרתם לציין אותם, וכן כתובת ומסלול העמוד לאחר הסרת פרמטרים לא רלוונטיים, קורסים הקשורים לדיווח, פרטי הדפדפן, גרסת האתר ומועד השליחה. המשוב נשלח באמצעות Resend לתיבת הדואר של מפעיל האתר. אימייל שתמסרו משמש למענה לפנייה בלבד.</p>
    <p>למניעת ספאם וכפילויות, כתובת הרשת מעובדת בשרת והופכת למזהה חד־כיווני עם מפתח סודי. Upstash Redis שומר מזהים, מונים ומצב שליחה למשך עד 24 שעות, בלי תוכן המשוב, כתובת האימייל או כתובת הרשת המקורית. Vercel ו־Resend מעבדים גם מידע תפעולי בהתאם למדיניות שלהם. עותקי המשוב בתיבת הדואר נשמרים לצורך טיפול בפנייה; אין מחיקה אוטומטית מתיבת הדואר מטעם האתר. אפשר לבקש בירור או מחיקה באמצעות טופס המשוב. אין לצרף סיסמאות או מידע רגיש שאינו נחוץ לדיווח.</p></section>
  </>;
}
const noop=()=>{};
/** Keep a selected course when a public link is used before the interactive app mounts. */
function preserveInitialCourse(event:MouseEvent<HTMLDivElement>){
 if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
 const link=event.target.closest<HTMLAnchorElement>('a[href]');
 if(!link||link.target||link.hasAttribute('download'))return;
 const target=new URL(link.href),course=new URLSearchParams(window.location.search).get('course');
 if(target.origin!==window.location.origin||!['/','/about','/feedback','/planner'].includes(target.pathname)||target.searchParams.has('course')||!course||!validCourseNumber(course))return;
 event.preventDefault();target.searchParams.set('course',course);navigateApp(target.pathname+target.search+target.hash);
}

/** One persistent, visible main heading on mobile and desktop, including the first paint. */
export function ExplorerMapHeading({count}:{count:number}){
 return <div className="map-heading"><span className="map-heading-icon"><GitBranch size={18}/></span><div><h1>עץ קורסים בטכניון</h1><p>עץ קדמים וקורסי המשך לתכנון הלימודים</p></div><span className="visible-count">{count} קורסים במפה</span></div>;
}
export function ExplorerIntro(){
 return <div className="sidebar-intro"><span className="eyebrow"><span/>מגלים את התמונה הגדולה</span><h2>עץ הקורסים.<br/>המסלול שלכם.</h2><p>עץ קדמים וקורסי המשך בטכניון. חפשו מקצועות, חקרו דרישות קדם וסננו לפי פקולטה או קטלוג תואר לתכנון הלימודים.</p></div>;
}
export function ExplorerInstructions(){
 return <div className="explore-instructions"><div className="sidebar-section-label">מכאן ממשיכים לחקור</div><div className="instruction"><span className="instruction-icon purple"><ArrowLeft size={17}/></span><div><strong>מסתכלים קדימה</strong><p>לחצו + בקורס כדי לגלות את קורסי ההמשך שלו.</p></div></div><div className="instruction"><span className="instruction-icon green"><ArrowRight size={17}/></span><div><strong>חוזרים צעד אחורה</strong><p>עברו עם העכבר על קורס כדי לחקור את הקדמים שלו.</p></div></div></div>;
}
export function ExplorerLoadingContent(){
 return <div className="loading-state initial-explorer-content"><LoaderCircle size={30} className="spin"/><h2>מחברים את הנקודות…</h2><p>טוענים את מפת קורסי הטכניון</p><div className="initial-loading-links"><a href="/about">אודות BranchQuest</a><a href="/feedback">שליחת משוב</a></div><noscript>יש להפעיל JavaScript כדי לחפש קורסים ולהשתמש במפה האינטראקטיבית.</noscript></div>;
}
function InitialFooter({progress=false,quiet=false}:{progress?:boolean;quiet?:boolean}){
 return <footer className="site-footer" aria-label="מידע על האתר">
  {progress&&<div className="saved-progress-controls initial-progress-controls"><span className="local-save-status" role="status">ההתקדמות נשמרת בדפדפן הזה</span><span className="marked-count">קורסים מסומנים: 0</span><button className="footer-destructive" disabled>ניקוי סימונים</button><span className="collection-control"><button type="button" className="marked-courses-trigger" disabled><Check size={12}/><span>רשימת מסומנים</span></button></span><span className="collection-control"><button type="button" className="added-courses-trigger" disabled><ListPlus size={13}/><span>קורסים שהוספתי (0)</span></button></span><button className="footer-destructive" disabled>איפוס התקדמות שמורה</button></div>}
  <FooterInformation quiet={quiet}/>
 </footer>;
}
/** Route-specific first paint in the real application layout, shared with the loading application. */
export function StaticPublicPage({route,onHelp}:{route:AppRoute|'not-found';onHelp?:()=>void}){
 if(route==='planner')return <div className="app-shell planner-shell" dir="rtl"><AppHeader view="planner" courses={[]} allCourses={[]} filtered={false} disabled searchAll={false} onSearchAllChange={noop} onSelect={noop} addedCourseIds={[]}/><main className="planner-loading"><h1>תכנון התואר</h1><p role="status">טוענים את התכנון והקורסים…</p><noscript>יש להפעיל JavaScript כדי לתכנן סמסטרים ולשמור התקדמות אקדמית.</noscript><a href="/about">אודות BranchQuest</a></main><InitialFooter quiet/></div>;
 if(route==='tree')return <div className="app-shell initial-explorer-shell" dir="rtl" onClickCapture={preserveInitialCourse}>
  <AppHeader courses={[]} allCourses={[]} filtered={false} disabled searchAll={false} onSearchAllChange={noop} onSelect={noop} addedCourseIds={[]} onHelp={onHelp}/>
  <main className="workspace">
   <aside className="sidebar"><ExplorerIntro/><AddedCoursesSummary loading/><ExplorerInstructions/><div className="sidebar-bottom"><div className="data-status"><span/><span>טוענים את מאגר הקורסים…</span></div><button disabled={!onHelp} onClick={onHelp}><Database size={14}/>על המאגר ומקורות המידע<ChevronLeft size={13}/></button><small>כל הפקולטות. מעבר לסמסטר אחד.</small></div></aside>
   <section className="map-workspace" aria-label="מפת קשרי הקורסים"><div className="map-toolbar"><ExplorerMapHeading count={0}/><div className="map-actions"><button className="filters-trigger" aria-label="פתיחת מסנני המפה" disabled><SlidersHorizontal size={15}/><span>מסננים</span></button><button className="mobile-tools-trigger initial-mobile-tools" aria-label="פעולות עץ" disabled><Menu size={19}/></button><span className="initial-desktop-action"><PrerequisiteHighlightToggle enabled={false} onChange={noop} disabled/></span><button className="initial-desktop-action" disabled title="איפוס ענפי העץ"><RotateCcw size={15}/><span>איפוס ענפים</span></button><button className="layers-button initial-desktop-action" disabled><Minus size={15}/><span>פחות שכבה</span></button><button className="layers-button initial-desktop-action" disabled><Layers size={15}/><span>עוד שכבה</span></button></div></div>
    <div className="graph-canvas"><button className="mobile-search-toggle initial-mobile-search" type="button" aria-label="חיפוש קורסים" disabled><Search size={20}/></button><ExplorerLoadingContent/></div>
    <div className="map-footnote"><ShieldCheck size={15}/><p>קשר במפה מציין דרישה לקורס. ייתכנו דרישות נוספות או חלופיות — בדקו את כלל הקדמים המלא בחלונית הקורס.</p><button disabled={!onHelp} onClick={onHelp}>פרטי המאגר<ExternalLink size={12}/></button></div>
   </section>
  </main><InitialFooter progress quiet/>
 </div>;
 const feedback=route==='feedback';
 return <div className={`app-shell ${feedback?'feedback-shell':'about-shell'}`} dir="rtl" onClickCapture={preserveInitialCourse}>
  <header className="about-header"><a className="about-brand" href="/" dir="ltr">BranchQuest<span>.</span></a><div className="about-header-actions"><ThemeToggle/><a className="about-back" href="/">חזרה למפת הקורסים ←</a></div></header>
  {route==='about'?<main className="about-content"><AboutContent/></main>:feedback?<main className="feedback-main"><section className="feedback-card initial-feedback-card"><span className="feedback-heading-icon"><Bug size={23}/></span><h1>דיווח על תקלה ושליחת משוב</h1><p className="feedback-intro">נתקלתם בתקלה? יש לכם רעיון לשיפור? נשמח לשמוע!</p><p className="initial-feedback-description">דווחו על תקלה, הציעו שיפור או ספרו לנו על מידע שגוי בקורס ב־BranchQuest. אפשר לשלוח משוב ללא כתובת אימייל; ציינו מספר קורס כשהוא רלוונטי.</p><p role="status">טוענים את טופס המשוב…</p><noscript>יש להפעיל JavaScript כדי להשתמש בטופס המשוב.</noscript><p><a href="/about">אודות BranchQuest</a></p></section></main>:<main className="about-content"><h1>העמוד לא נמצא</h1><p>הכתובת הזו אינה עמוד באתר BranchQuest.</p><a className="about-back" href="/">חזרה למפת הקורסים</a></main>}
  <InitialFooter/>
 </div>;
}
