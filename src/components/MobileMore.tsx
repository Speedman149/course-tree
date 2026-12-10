import {type ReactNode} from 'react';
import {BookOpen,Download,GitBranch,Heart,HelpCircle,Inbox,LayoutList,MessageSquare,ShieldCheck,SlidersHorizontal,Trash2} from 'lucide-react';
import ImportDialog from './ImportDialog';
import ThemeToggle from './ThemeToggle';
import {navigateApp} from '../lib/navigation';
import {plannerCommand,type PlannerCommand} from '../lib/planner-commands';
export default function MobileMore({view,onClose,onFilters,onTranscript,onCheesefork,onTreeActions,onHelp,onFeedback,onData,onResetTree}:{view:'tree'|'planner';onClose:()=>void;onFilters:()=>void;onTranscript:()=>void;onCheesefork:()=>void;onTreeActions:()=>void;onHelp:()=>void;onFeedback:()=>void;onData:()=>void;onResetTree:()=>void}){
 const act=(fn:()=>void)=>()=>{fn();};
 const command=(c:PlannerCommand)=>act(()=>plannerCommand(c));
 const row=(label:string,icon:ReactNode,fn:()=>void)=><button className="mobile-menu-row" onClick={fn}>{icon}<span>{label}</span></button>;
 return <ImportDialog dismissOnBackdrop title="עוד" closeLabel="סגירת עוד" className="mobile-more-dialog" onClose={onClose} footer={<button onClick={onClose}>חזרה ל{view==='planner'?'תכנון':'עץ'}</button>}>
 <section><h3>לימודים ותכנון</h3>{row('בחירת תואר, קטלוג ומסננים',<SlidersHorizontal size={19}/>,act(onFilters))}{view==='planner'?<>{row('התקדמות ודרישות התואר',<BookOpen size={19}/>,command('progress'))}{row('רשימת רצויים',<Heart size={19}/>,command('wishlist'))}{row('רשימת פטורים',<ShieldCheck size={19}/>,command('exemptions'))}{row('קורסים ללא סמסטר',<Inbox size={19}/>,command('unassigned'))}{row('קורסים שהושלמו',<BookOpen size={19}/>,command('completed'))}{row('רשומות לבדיקה',<LayoutList size={19}/>,command('review'))}{row('בחירת קורסים מכמה סמסטרים',<LayoutList size={19}/>,()=>{onClose();plannerCommand('selection');})}</>:row('פעולות עץ, סימונים ותצוגה',<GitBranch size={19}/>,act(onTreeActions))}</section>
 <section><h3>ייבוא, שיתוף וגיבוי</h3>{row('ייבוא גיליון ציונים',<Download size={19}/>,act(onTranscript))}{row('ייבוא מ־Cheesefork',<Download size={19}/>,act(onCheesefork))}{view==='planner'&&<>{row('שיתוף תוכנית',<BookOpen size={19}/>,command('share'))}{row('ייבוא תוכנית ושחזור גיבוי',<Download size={19}/>,command('import'))}{row('גיבוי אקדמי אישי',<ShieldCheck size={19}/>,command('backup'))}</>}{view==='planner'&&<p>שיתוף ציבורי אינו כולל ציונים. גיבוי אישי שומר גם את ההיסטוריה והציונים.</p>}</section>
 <section><h3>תצוגה ועזרה</h3><ThemeToggle/>{row('איך זה עובד?',<HelpCircle size={19}/>,act(onHelp))}{row('אודות',<BookOpen size={19}/>,act(()=>navigateApp('/about')))}{row('שליחת משוב',<MessageSquare size={19}/>,act(onFeedback))}{row('המאגר ומגבלות המידע',<BookOpen size={19}/>,act(onData))}</section>
 <section className="mobile-menu-danger"><h3>ניהול נתונים</h3>{view==='planner'&&<details className="planner-data-limit"><summary>תכנית מומלצת ומבחנים</summary><p>אין במאגר הנוכחי שיוך רשמי אמין לסמסטרים או מועדי מבחן מעודכנים. לא מוצגים תאריכים משוערים.</p></details>}{view==='planner'?<>{row('הוספת קורסי חובה שעדיין אינם ברשומות',<LayoutList size={19}/>,command('mandatory'))}<p>קורסי החובה המפורשים החסרים יתווספו לרשימת ״ללא סמסטר״.</p>{row('איפוס תכנון התואר',<Trash2 size={19}/>,command('reset'))}</>:row('איפוס נתוני העץ והסימונים',<Trash2 size={19}/>,act(onResetTree))}</section>
 </ImportDialog>;
}
