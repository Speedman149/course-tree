import {restoreTaskFocus} from './task-focus';
import {useLayoutEffect,useRef,useSyncExternalStore,type CSSProperties,type RefObject} from 'react';
import {useMobileLayout} from './use-mobile-layout';
type ScrollPosition={element:HTMLElement;top:number;left:number};
type Layer={id:symbol;order:number;root:RefObject<HTMLElement|null>;modal:boolean;scroll:RefObject<ScrollPosition[]|undefined>};
const layers:Layer[]=[],listeners=new Set<()=>void>();
let revision=0,dragging=false,nextOrder=0,replacedOpener:HTMLElement|null=null;
export const taskLayerCount=()=>layers.length;
export const topTaskElement=()=>layers.at(-1)?.root.current;
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
const snapshot=()=>revision;
function publish(){revision++;listeners.forEach(fn=>fn());}
export function setTaskDragging(value:boolean){if(dragging!==value){dragging=value;publish();}}
export function useTaskWorkspaceBlocked(){useSyncExternalStore(subscribe,snapshot,()=>0);return !dragging&&layers.some(l=>l.modal);}
/** Mounted parents retain drafts, scroll and selection. Only the top task receives input.
 * Order belongs to the task instance: React can reconnect layout effects after a
 * lazy stylesheet suspends, without turning the parent into its own child's overlay. */
export function useTaskLayer(root:RefObject<HTMLElement|null>,open=true,modal=true){
 const captured=useRef<HTMLElement|null>(null),renderOpen=useRef(false),order=useRef<number|null>(null);
 if(open&&!renderOpen.current){order.current=++nextOrder;if(typeof document!=='undefined')captured.current=document.activeElement as HTMLElement|null;}
 if(!open)order.current=null;
 renderOpen.current=open;
 const id=useRef(Symbol('task-layer')).current,lastFocus=useRef<HTMLElement|null>(null),wasCovered=useRef(false),scroll=useRef<ScrollPosition[]|undefined>(undefined);
 useSyncExternalStore(subscribe,snapshot,()=>0);
 useLayoutEffect(()=>{
  if(!open)return;
  const focused=document.activeElement as HTMLElement|null,opener=captured.current?.isConnected&&captured.current!==document.body?captured.current:focused&&focused!==document.body?focused:replacedOpener;
  replacedOpener=null;
  const ordinal=order.current!,parent=layers.filter(l=>l.order<ordinal).at(-1);
  if(parent?.root.current)parent.scroll.current=[parent.root.current,...parent.root.current.querySelectorAll<HTMLElement>('*')].filter(el=>el.scrollTop!==0||el.scrollLeft!==0).map(element=>({element,top:element.scrollTop,left:element.scrollLeft}));
  const layer:Layer={id,order:ordinal,root,modal,scroll};layers.push(layer);layers.sort((a,b)=>a.order-b.order);publish();
  return()=>{const at=layers.indexOf(layer);if(at>=0)layers.splice(at,1);publish();replacedOpener=opener;queueMicrotask(()=>{if(replacedOpener===opener)replacedOpener=null;});restoreTaskFocus(opener);};
 },[id,root,open]);
 useLayoutEffect(()=>{const layer=layers.find(l=>l.id===id);if(layer&&layer.modal!==modal){layer.modal=modal;publish();}},[id,modal]);
 const position=layers.findIndex(l=>l.id===id),covered=open&&position>=0&&position<layers.length-1;
 useLayoutEffect(()=>{const element=root.current;if(!element||!open)return;const remember=(e:FocusEvent)=>{lastFocus.current=e.target as HTMLElement;};element.addEventListener('focusin',remember);return()=>element.removeEventListener('focusin',remember);},[root,open]);
 useLayoutEffect(()=>{
  let frame=0;
  if(wasCovered.current&&!covered){const saved=scroll.current,restore=()=>saved?.forEach(({element,top,left})=>{element.scrollTop=top;element.scrollLeft=left;});restore();frame=requestAnimationFrame(()=>{restore();const el=lastFocus.current?.isConnected?lastFocus.current:root.current?.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),summary');if(!el?.closest('[inert]'))el?.focus({preventScroll:true});});}
  wasCovered.current=covered;return()=>cancelAnimationFrame(frame);
 },[covered,root]);
 return {covered,style:{zIndex:100+Math.max(0,position)*10,...(covered&&dragging?{visibility:'hidden'}:{})} as CSSProperties};
}
export function useBrowseTaskLayer(root:RefObject<HTMLElement|null>){return useTaskLayer(root,true,useMobileLayout());}
