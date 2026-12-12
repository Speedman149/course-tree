import {useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {lockOverlayScroll} from '../lib/overlay-scroll';
import {restoreTaskFocus} from '../lib/task-focus';
import {useTaskNavigation} from '../lib/mobile-task-navigation';
import {useTaskLayer} from '../lib/task-layers';
import TaskUndo from './TaskUndo';
import {Download,X} from 'lucide-react';

const visualStyles=new URL('../planner-visual.css',import.meta.url).href;
export default function ImportDialog({title,onClose,children,footer,icon,className='',closeLabel='סגירה',dismissOnBackdrop=false}:{icon?:ReactNode;className?:string;closeLabel?:string;dismissOnBackdrop?:boolean;title:string;onClose:()=>void;children:ReactNode;footer:ReactNode}){
 const titleId=useId(),panel=useRef<HTMLDivElement>(null),[bounds,setBounds]=useState<CSSProperties>({}),dirty=useRef(false),layer=useRef<HTMLDivElement>(null);
 const {covered,style:layerStyle}=useTaskLayer(layer);
 const allowDiscard=()=>!dirty.current||window.confirm('יש פרטים שטרם נשמרו. לצאת מהחלונית ולבטל אותם?');
 useTaskNavigation(true,onClose,()=>{const reviewing=!!panel.current?.querySelector('.academic-conflicts,.share-import-summary,.transcript-preview,.cheesefork-courses');return reviewing?window.confirm('הבדיקה עדיין פתוחה. לחזור בלי לאשר את השינויים?'):allowDiscard();});

 useLayoutEffect(()=>{const update=()=>{const v=window.visualViewport;setBounds({top:v?.offsetTop??0,left:v?.offsetLeft??0,width:v?.width??innerWidth,height:v?.height??innerHeight});};update();window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);window.visualViewport?.addEventListener('scroll',update);return()=>{window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);window.visualViewport?.removeEventListener('scroll',update);};},[]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,releaseScroll=lockOverlayScroll();const frame=requestAnimationFrame(()=>panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus());return()=>{cancelAnimationFrame(frame);releaseScroll();restoreTaskFocus(previous);};},[]);
 // A focused action can become disabled while loading, leaving focus on body.
 // Escape still belongs to this task, rather than a floating parent collection.
 useEffect(()=>{if(covered)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();if(allowDiscard())onClose();}};document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);},[covered,onClose]);
 return createPortal(<div ref={layer} className="modal-overlay cheesefork-overlay" aria-hidden={covered||undefined} inert={covered||undefined} style={{...bounds,...layerStyle}} onPointerDown={event=>{if(event.target===event.currentTarget){event.preventDefault();if(dismissOnBackdrop&&allowDiscard())onClose();}}}><div className={`modal cheesefork-modal transcript-modal nodrag nopan nowheel ${className}`} ref={panel} onClickCapture={event=>{if((event.target as Element).closest('[role="radio"],[data-destination]'))dirty.current=true;}} onInputCapture={()=>{dirty.current=true;}} onChangeCapture={()=>{dirty.current=true;}} role="dialog" aria-modal="true" aria-labelledby={titleId} dir="rtl" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(allowDiscard())onClose();}if(e.key!=='Tab')return;const items=[...e.currentTarget.querySelectorAll<HTMLElement>('button,input,select,textarea,summary,a[href],[tabindex="0"]')].filter(i=>!i.hasAttribute('disabled')&&i.tabIndex>=0&&i.getClientRects().length);const first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first?.focus();}}}>
 <link rel="stylesheet" href={visualStyles} precedence="planner-visual"/><header className="cheesefork-heading">{icon??<Download size={21}/>}<h2 id={titleId}>{title}</h2>{className.includes('mobile-more-dialog')&&<TaskUndo/>}<button type="button" className="icon-button" aria-label={closeLabel} onClick={()=>{if(allowDiscard())onClose();}}><X size={20}/></button></header><div className="cheesefork-body">{children}</div><footer className="cheesefork-footer" onClickCapture={event=>{if((event.target as Element).closest('[data-dialog-close]')&&!allowDiscard()){event.preventDefault();event.stopPropagation();}}}>{footer}</footer></div></div>,document.body);
}
