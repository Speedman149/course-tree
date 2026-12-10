import {useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {lockOverlayScroll} from '../lib/overlay-scroll';
import {restoreTaskFocus} from '../lib/task-focus';
import {X} from 'lucide-react';
import {useMobileLayout} from '../lib/use-mobile-layout';
import {useTaskNavigation} from '../lib/mobile-task-navigation';
/** One lightweight browsing panel. Desktop board stays operable; mobile is a focus-trapped sheet. */
export default function PlannerSidePanel({title,onClose,children,initialFocus}:{title:string;onClose:()=>void;children:ReactNode;initialFocus?:string}){
 useTaskNavigation(true,onClose);
 const compact=useMobileLayout();
 const panel=useRef<HTMLElement>(null),titleId=useId(),mobile=compact,[bounds,setBounds]=useState<CSSProperties>({}),[covered,setCovered]=useState(false);
 const lastFocus=useRef<HTMLElement|null>(null),wasCovered=useRef(false);
 useEffect(()=>{
  let focusFrame=0;
  const update=()=>{
   const layers=[...document.querySelectorAll('.planner-panel-layer')],isCovered=!!document.querySelector('.modal-overlay [role="dialog"]')||layers.at(-1)!==panel.current?.parentElement;
   setCovered(isCovered);
   if(isCovered){cancelAnimationFrame(focusFrame);return;}
   // Undo or removal may unmount the focused control. Keep keyboard actions in the active task.
   if(panel.current?.getAttribute('aria-modal')==='true'&&document.activeElement===document.body){
    cancelAnimationFrame(focusFrame);focusFrame=requestAnimationFrame(()=>{
     if(document.activeElement!==document.body||panel.current?.closest('[inert]')||document.querySelector('.modal-overlay [role="dialog"]'))return;
     panel.current?.querySelector<HTMLElement>('button,input')?.focus({preventScroll:true});
    });
   }
  };
  const observer=new MutationObserver(update);observer.observe(document.body,{childList:true,subtree:true});update();return()=>{observer.disconnect();cancelAnimationFrame(focusFrame);};
 },[]);
 useEffect(()=>{if(wasCovered.current&&!covered){const frame=requestAnimationFrame(()=>{if(document.querySelector('.modal-overlay [role="dialog"]'))return;const target=lastFocus.current?.isConnected?lastFocus.current:panel.current?.querySelector<HTMLElement>('input,button');target?.focus({preventScroll:true});});wasCovered.current=covered;return()=>cancelAnimationFrame(frame);}wasCovered.current=covered;},[covered]);
 const close=useRef(onClose);close.current=onClose;
 useLayoutEffect(()=>{const update=()=>{const v=visualViewport;setBounds(mobile?{top:v?.offsetTop??0,height:v?.height??innerHeight,width:v?.width??innerWidth,left:v?.offsetLeft??0}:{});};update();visualViewport?.addEventListener('resize',update);visualViewport?.addEventListener('scroll',update);return()=>{visualViewport?.removeEventListener('resize',update);visualViewport?.removeEventListener('scroll',update);};},[mobile]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,frame=requestAnimationFrame(()=>panel.current?.querySelector<HTMLElement>(initialFocus??'button')?.focus({preventScroll:true}));return()=>{cancelAnimationFrame(frame);restoreTaskFocus(previous);};},[initialFocus]);
 useEffect(()=>{if(!mobile)return;return lockOverlayScroll();},[mobile]);
 return createPortal(<div aria-hidden={covered||undefined} inert={covered||undefined} className={`planner-panel-layer ${mobile?'is-mobile':''}`} style={mobile?bounds:undefined} onPointerDown={e=>{if(mobile&&e.target===e.currentTarget)close.current();}}><aside className="planner-side-panel" ref={panel} onFocusCapture={event=>{lastFocus.current=event.target as HTMLElement;}} role={mobile?'dialog':'region'} aria-modal={mobile||undefined} aria-labelledby={titleId} dir="rtl" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current();return;}if(!mobile||e.key!=='Tab')return;const items=[...e.currentTarget.querySelectorAll<HTMLElement>('button,input,select,summary,a[href],[tabindex="0"]')].filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement as HTMLElement))){e.preventDefault();first?.focus();}}}><header><h2 id={titleId}>{title}</h2><button type="button" aria-label={`סגירת ${title}`} onClick={onClose}><X size={19}/></button></header><div className="planner-side-panel-body">{children}</div></aside></div>,document.body);
}
