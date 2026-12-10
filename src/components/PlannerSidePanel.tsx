import {useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {lockOverlayScroll} from '../lib/overlay-scroll';
import {restoreTaskFocus} from '../lib/task-focus';
import {useBrowseTaskLayer} from '../lib/task-layers';
import TaskUndo from './TaskUndo';
import {X} from 'lucide-react';
import {useMobileLayout} from '../lib/use-mobile-layout';
import {useTaskNavigation} from '../lib/mobile-task-navigation';
/** One lightweight browsing panel. Desktop board stays operable; mobile is a focus-trapped sheet. */
export default function PlannerSidePanel({title,onClose,children,initialFocus}:{title:string;onClose:()=>void;children:ReactNode;initialFocus?:string}){
 useTaskNavigation(true,onClose);
 const compact=useMobileLayout();
 const panel=useRef<HTMLElement>(null),titleId=useId(),mobile=compact,[bounds,setBounds]=useState<CSSProperties>({});
 const layer=useRef<HTMLDivElement>(null),{covered,style:layerStyle}=useBrowseTaskLayer(layer);
 // Removing a focused row (including Undo) must leave focus in the active mobile sheet.
 useEffect(()=>{if(!mobile||covered)return;let frame=0;const observer=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!layer.current?.inert&&document.activeElement===document.body)panel.current?.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled)')?.focus({preventScroll:true});});});observer.observe(panel.current!,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});return()=>{observer.disconnect();cancelAnimationFrame(frame);};},[mobile,covered]);
 const close=useRef(onClose);close.current=onClose;
 useLayoutEffect(()=>{const update=()=>{const v=visualViewport;setBounds(mobile?{top:v?.offsetTop??0,height:v?.height??innerHeight,width:v?.width??innerWidth,left:v?.offsetLeft??0}:{});};update();visualViewport?.addEventListener('resize',update);visualViewport?.addEventListener('scroll',update);return()=>{visualViewport?.removeEventListener('resize',update);visualViewport?.removeEventListener('scroll',update);};},[mobile]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,frame=requestAnimationFrame(()=>panel.current?.querySelector<HTMLElement>(initialFocus??'button:not(:disabled)')?.focus({preventScroll:true}));return()=>{cancelAnimationFrame(frame);restoreTaskFocus(previous);};},[initialFocus]);
 useEffect(()=>{if(!mobile)return;return lockOverlayScroll();},[mobile]);
 return createPortal(<div ref={layer} aria-hidden={covered||undefined} inert={covered||undefined} className={`planner-panel-layer ${mobile?'is-mobile':''}`} style={{...(mobile?bounds:{}),...layerStyle}} onPointerDown={e=>{if(mobile&&e.target===e.currentTarget)close.current();}}><aside className="planner-side-panel" ref={panel} role={mobile?'dialog':'region'} aria-modal={mobile||undefined} aria-labelledby={titleId} dir="rtl" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current();return;}if(!mobile||e.key!=='Tab')return;const items=[...e.currentTarget.querySelectorAll<HTMLElement>('button,input,select,summary,a[href],[tabindex="0"]')].filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first?.focus();}}}><header><h2 id={titleId}>{title}</h2><TaskUndo/><button type="button" aria-label={`סגירת ${title}`} onClick={onClose}><X size={19}/></button></header><div className="planner-side-panel-body">{children}</div></aside></div>,document.body);
}
