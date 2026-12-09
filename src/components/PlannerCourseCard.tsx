import {memo,type CSSProperties,type ReactNode} from 'react';
import {CalendarDays,Check,Clock,Eye,ShieldCheck,TriangleAlert} from 'lucide-react';
import type {Course} from '../types';
import {STATUS_LABELS,type AcademicEntry,type AcademicStatus} from '../lib/academic';
import {courseAppearance,facultyDisplayColor} from '../lib/faculty-colors';
const visualStyles=new URL('../planner-visual.css',import.meta.url).href;
const statusIcons={planned:CalendarDays,completed:Check,'in-progress':Clock,failed:TriangleAlert,'exempt-credit':ShieldCheck,'exempt-zero':ShieldCheck,review:Eye};
export function AcademicStatusBadge({status}:{status:AcademicStatus}){const Icon=statusIcons[status];return <span className={`academic-status status-badge-${status}`}><Icon size={12} aria-hidden="true"/>{STATUS_LABELS[status]}</span>;}
export function AcademicStatusPicker({value,onChange,label='מצב אקדמי',review=false}:{value:AcademicStatus;onChange:(value:AcademicStatus)=>void;label?:string;review?:boolean}){
 const statuses=(['planned','in-progress','completed','failed','exempt-credit','exempt-zero','review'] as AcademicStatus[]).filter(s=>review||s!=='review');
 return <div className="academic-status-picker" role="radiogroup" aria-label={label} data-value={value} onKeyDown={event=>{const i=statuses.indexOf(value),next=event.key==='ArrowLeft'||event.key==='ArrowDown'?(i+1)%statuses.length:event.key==='ArrowRight'||event.key==='ArrowUp'?(i+statuses.length-1)%statuses.length:event.key==='Home'?0:event.key==='End'?statuses.length-1:-1;if(next<0)return;event.preventDefault();onChange(statuses[next]);event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();}}>{statuses.map(status=><button type="button" role="radio" aria-checked={value===status} tabIndex={value===status?0:-1} key={status} onClick={()=>onChange(status)}><AcademicStatusBadge status={status}/></button>)}</div>;
}
export function CourseIdentity({course,courseId,children,fallbackName}:{course?:Course;courseId:string;children?:ReactNode;fallbackName?:string}){const appearance=courseAppearance(course);return <span className="course-identity" style={{'--faculty-color':facultyDisplayColor(appearance.id)} as CSSProperties}><strong>{course?.name??fallbackName??'קורס שאינו במאגר הנוכחי'}</strong><small><bdi dir="ltr">{course?.id??courseId}</bdi> · {appearance.label}</small>{children}</span>;}
interface Props {course?:Course;courseId:string;entry?:AcademicEntry;onOpen?:()=>void;handle?:ReactNode;indicator?:ReactNode;actions?:ReactNode;children?:ReactNode;className?:string;selected?:boolean;showFaculty?:boolean;showStatus?:boolean}
/** Shared visual shell. Read-only variants mount no editor, evaluator, or drag subscription. */
export default memo(function PlannerCourseCard({course,courseId,entry,onOpen,handle,indicator,actions,children,className='',selected=false,showFaculty=false,showStatus=true}:Props){
 const appearance=courseAppearance(course),credits=entry?.status==='exempt-zero'?0:entry?.credits??course?.credits;
 return <><link rel="stylesheet" href={visualStyles} precedence="planner-visual"/><article className={`planner-course course-card ${entry?'status-'+entry.status:''} ${selected?'is-selected':''} ${className}`} style={{'--faculty-color':facultyDisplayColor(appearance.id)} as CSSProperties} data-entry={entry?.id} data-card-entry={entry?.id}>
 <div className="planner-course-top">{handle}<bdi dir="ltr" className="planner-course-number">{course?.id??courseId}</bdi><span className="planner-course-points">{credits??'—'} נק״ז{entry&&entry.quantity>1&&` ×${entry.quantity}`}</span>{indicator}</div>
 {onOpen?<button type="button" className="planner-course-title" onClick={onOpen}>{course?.name??`קורס לא מוכר ${courseId}`}</button>:<h3 className="planner-course-title">{course?.name??`קורס לא מוכר ${courseId}`}</h3>}
 {showFaculty&&<small className="course-card-faculty">{appearance.label}</small>}
 {(entry||actions)&&<div className="planner-course-meta">{entry&&showStatus&&<AcademicStatusBadge status={entry.status}/>} {entry?.grade!==undefined&&<span className="planner-course-grade">ציון <bdi>{entry.grade}</bdi></span>}{actions&&<span className="planner-course-actions">{actions}</span>}</div>}
 {children}</article></>;
});
