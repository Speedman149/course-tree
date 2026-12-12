import {Bug, CircleHelp, GitBranch, GraduationCap, RotateCcw,SlidersHorizontal} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import CourseSearch from './CourseSearch';
import MobileNavigation from './MobileNavigation';
import {navigateApp} from '../lib/navigation';
import type {Course} from '../types';
interface Props {
 courses:Course[]; allCourses:Course[]; filtered:boolean; disabled:boolean; searchAll:boolean;
 onSearchAllChange:(value:boolean)=>void; onSelect:(course:Course)=>void;
 addedCourseIds:readonly string[];
 view?:'tree'|'planner';
 onFilters?:()=>void;scopeLabel?:string;scopeDescription?:string;hasFilters?:boolean;partialCatalog?:boolean;
 onHelp?:()=>void; onFeedback?:()=>void; onSearch?:()=>void; onMore?:()=>void; onUndo?:()=>void; canUndo?:boolean;
}
/** The same header is used by the initial HTML and the interactive explorer. */
export default function AppHeader(props:Props){
 return <header className={`app-header ${props.onMore?'':'is-initial-header'}`}>
  <a className="brand" href="/" aria-label="BranchQuest — לדף הבית"><span className="brand-mark"><GitBranch size={24}/></span><span><strong dir="ltr">BranchQuest<span className="brand-dot">.</span></strong><small>לגלות לאן אפשר להמשיך</small></span></a>
  {props.onFilters&&<button className="mobile-header-filters" aria-label={`בחירת תואר ומסננים${props.scopeDescription?' · '+props.scopeDescription:''}`} title={props.scopeDescription??'בחירת תואר ומסננים'} onClick={props.onFilters}><SlidersHorizontal size={19}/><span className="mobile-filter-program">{props.scopeLabel??'תואר ומסננים'}</span><span className="mobile-filter-short" aria-hidden="true">מסננים</span>{props.hasFilters&&<i aria-label={props.partialCatalog?'מידע חלקי':'מסננים פעילים'} className={props.partialCatalog?'is-partial':''}/>}</button>}
  {props.onUndo&&<button className="mobile-header-undo" aria-label="ביטול פעולה" disabled={!props.canUndo} onClick={props.onUndo}><RotateCcw size={19}/><span>ביטול</span></button>}<a className="mobile-header-feedback" href="/feedback" aria-label="דיווח על תקלה או שליחת משוב" onClick={props.onFeedback?e=>{e.preventDefault();props.onFeedback?.();}:undefined}><Bug size={19}/></a><span className="mobile-workspace-identity">{props.view==='planner'?'תכנון התואר':'עץ קדמים'}</span>{props.onSearch&&props.onMore&&<MobileNavigation view={props.view??'tree'} onSearch={props.onSearch} onMore={props.onMore}/>}
  <nav className="app-view-nav" aria-label="תצוגת היישום"><a href="/" aria-current={(props.view??'tree')==='tree'?'page':undefined} onClick={e=>{if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigateApp('/');}}}>עץ קדמים</a><a href="/planner" aria-current={props.view==='planner'?'page':undefined} onClick={e=>{if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigateApp('/planner');}}}>תכנון התואר</a></nav>
  {props.view!=='planner'&&<div className="desktop-course-search"><CourseSearch courses={props.courses} allCourses={props.allCourses} filtered={props.filtered} disabled={props.disabled} searchAll={props.searchAll} onSearchAllChange={props.onSearchAllChange} onSelect={props.onSelect} addedCourseIds={props.addedCourseIds}/></div>}
  <div className="header-actions"><span className="header-icon-actions"><a className="feedback-trigger" href="/feedback" title="דיווח על תקלה או שליחת משוב" aria-label="דיווח על תקלה או שליחת משוב" onClick={props.onFeedback?event=>{event.preventDefault();props.onFeedback?.();}:undefined}><Bug size={19}/></a><ThemeToggle/></span><span className="technion-tag"><GraduationCap size={19}/>הטכניון</span><span className="header-divider"/><button className="help-button" aria-label="איך זה עובד?" disabled={!props.onHelp} onClick={props.onHelp}><CircleHelp size={18}/><span>איך זה עובד?</span></button></div>
 </header>;
}
