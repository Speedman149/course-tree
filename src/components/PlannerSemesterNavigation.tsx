import {memo,useEffect,useState,type RefObject} from 'react';
import {CalendarDays} from 'lucide-react';
import {semesterLabel,semesterPeriod,type Semester} from '../lib/academic';
interface Props {groups:Semester[][];currentSemester:string|null;rail:RefObject<HTMLDivElement|null>}
/** Scrolling updates this small navigator without rendering the course boards again. */
export default memo(function PlannerSemesterNavigation({groups,currentSemester,rail}:Props){
 const [period,setPeriod]=useState<number|null>(null);
 useEffect(()=>{const root=rail.current;if(!root)return;const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting&&e.intersectionRatio>.6).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(visible)setPeriod(Number((visible.target as HTMLElement).dataset.semesterGroup));},{root,threshold:[.6,.9]});root.querySelectorAll('[data-semester-group]').forEach(e=>observer.observe(e));return()=>observer.disconnect();},[groups,rail]);
 return <nav className="planner-semester-nav" aria-label="ניווט בין סמסטרים"><button disabled={!currentSemester} aria-label="לסמסטר הנוכחי" onClick={()=>window.dispatchEvent(new CustomEvent('planner:show-semester',{detail:currentSemester}))}><CalendarDays size={13}/>נוכחי</button>{groups.map(group=>{const key=semesterPeriod(group[0]);return <button key={key} aria-current={period===key?'true':undefined} onClick={()=>{setPeriod(key);rail.current?.querySelector(`[data-semester-group="${key}"]`)?.scrollIntoView({block:'nearest',inline:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});}}>{semesterLabel({...group[0],name:undefined,alternative:undefined})}</button>;})}</nav>;
});
