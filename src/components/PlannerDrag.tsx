import {useCallback,useEffect,useRef,useState,useId,type ReactNode,type HTMLAttributes} from 'react';
import {DragDropProvider,useDragDropManager,useDraggable,useDroppable,PointerSensor,type DragDropEventHandlers} from '@dnd-kit/react';
import {Accessibility,AutoScroller,Feedback,PointerActivationConstraints} from '@dnd-kit/dom';
import {createPortal} from 'react-dom';
import {BookOpen,Heart,ShieldCheck} from 'lucide-react';
import {entryCourse,semesterLabel,type AcademicState} from '../lib/academic';
import type {AcademicStore} from '../lib/use-academic';
import type {CourseIndex} from '../lib/graph';
import {setTaskDragging} from '../lib/task-layers';
import {edgeScroll,validPlannerDrop,type DropTarget} from '../lib/use-planner-drag';
const sensors=[PointerSensor.configure({
 activatorElements:source=>[source.element],
 activationConstraints:event=>[new PointerActivationConstraints.Distance({value:event.pointerType==='touch'?8:5})],
 preventActivation:event=>{const target=event.target instanceof Element?event.target:null;if(event.pointerType==='touch'&&!target?.closest('.planner-drag-handle'))return true;return !!target?.closest('button,input,select,textarea,a,summary')&&!target.closest('.planner-drag-handle');},
})];
const plugins:React.ComponentProps<typeof DragDropProvider>['plugins']=defaults=>defaults.filter(plugin=>plugin!==Accessibility&&plugin!==AutoScroller&&plugin!==Feedback);
interface Props {state:AcademicState;send:AcademicStore['send'];index:CourseIndex;onNotice:(text:string)=>void;children:ReactNode}
/** Sensors own the input lifecycle; React alone owns the academic model and course DOM.
 * Pointer motion updates presentation refs, never the academic store or parent workspace. */
export function PlannerDragProvider({state,send,index,onNotice,children}:Props){
 const latest=useRef({state,send,onNotice});latest.current={state,send,onNotice};
 const [dragId,setDragId]=useState<string|null>(null),preview=useRef<HTMLDivElement>(null),rawPoint=useRef<{x:number;y:number}|null>(null);
 const moving=useRef<string|null>(null),snapshot=useRef<AcademicState|null>(null),target=useRef<DropTarget|null>(null),point=useRef({x:-100,y:-100}),frame=useRef(0),clock=useRef(0),live=useRef<HTMLSpanElement>(null),marked=useRef<Element[]>([]);
 const decorate=useCallback((next:DropTarget|null)=>{
  if(target.current?.location===next?.location&&target.current?.before===next?.before&&(!next||marked.current[0]===document.elementFromPoint(point.current.x,point.current.y)?.closest('[data-drop-location]')))return;
  for(const el of marked.current)el.classList.remove('drop-target','is-drop-position');marked.current=[];target.current=next;
  if(!next){if(live.current)live.current.textContent='אין יעד מתאים';return;}
  const containers=[...document.querySelectorAll<HTMLElement>('[data-drop-location]')],container=containers.find(el=>el.dataset.dropLocation===next.location&&el.contains(document.elementFromPoint(point.current.x,point.current.y)))??containers.find(el=>el.dataset.dropLocation===next.location);
  if(container){container.classList.add('drop-target');marked.current.push(container);const marker=[...container.querySelectorAll<HTMLElement>('[data-insert-location]')].find(el=>el.dataset.insertLocation===next.location&&el.dataset.before===(next.before??''));if(marker){marker.classList.add('is-drop-position');marked.current.push(marker);}}
  if(live.current){const s=latest.current.state.semesters.find(s=>s.id===next.location);live.current.textContent='יעד גרירה: '+(s?semesterLabel(s):next.location==='wishlist'?'רצויים':next.location==='exemptions'?'פטורים':'ללא סמסטר');}
 },[]);
 const locate=useCallback((x:number,y:number)=>{
  const current=latest.current.state,entry=current.entries.find(e=>e.id===moving.current),hit=document.elementFromPoint(x,y),container=hit?.closest<HTMLElement>('[data-drop-location]');
  if(!entry||!container||!validPlannerDrop(entry,container.dataset.dropLocation!,current)){decorate(null);return;}
  if(container instanceof HTMLDetailsElement)container.open=true;
  const cards=[...container.querySelectorAll<HTMLElement>('[data-card-entry]')].filter(el=>el.dataset.cardEntry!==entry.id&&el.closest('[data-drop-location]')===container&&el.getClientRects().length);
  const before=cards.find(el=>{const b=el.getBoundingClientRect();return y<b.top+b.height/2;})?.dataset.cardEntry;
  decorate({location:container.dataset.dropLocation!,before});
 },[decorate]);
 const cleanup=useCallback(()=>{
  cancelAnimationFrame(frame.current);frame.current=0;moving.current=null;snapshot.current=null;
  for(const el of document.querySelectorAll('.drop-valid,.drop-invalid,.drop-target,.is-drop-position,.is-dragging'))el.classList.remove('drop-valid','drop-invalid','drop-target','is-drop-position','is-dragging');
  target.current=null;marked.current=[];setDragId(null);setTaskDragging(false);document.body.classList.remove('planner-fallback-active');if(live.current)live.current.textContent='הגרירה הסתיימה';
 },[]);
 useEffect(()=>{const track=(event:PointerEvent)=>{rawPoint.current={x:event.clientX,y:event.clientY};if(moving.current)point.current=rawPoint.current;};document.addEventListener('pointermove',track,true);document.addEventListener('pointerdown',track,true);return()=>{document.removeEventListener('pointermove',track,true);document.removeEventListener('pointerdown',track,true);cleanup();};},[cleanup]);
 const start:DragDropEventHandlers['onDragStart']=event=>{
  const id=String(event.operation.source?.data.entryId??''),entry=latest.current.state.entries.find(e=>e.id===id);if(!entry)return;
  moving.current=id;snapshot.current=latest.current.state;point.current=event.nativeEvent instanceof PointerEvent?(rawPoint.current??event.operation.position.current):event.operation.position.current;clock.current=0;setDragId(id);setTaskDragging(true);
  document.querySelector('[data-plan-scroll]')?.classList.add('is-dragging');
  for(const el of document.querySelectorAll<HTMLElement>('[data-drop-location]'))el.classList.add(validPlannerDrop(entry,el.dataset.dropLocation!,latest.current.state)?'drop-valid':'drop-invalid');
  const launcher=document.querySelector<HTMLElement>('[data-list-kind=wishlist]');
  const tick=(time:number)=>{if(!moving.current)return;const factor=clock.current?Math.min(6,(time-clock.current)/16.67):1;clock.current=time;const fallback=document.querySelector<HTMLElement>('.planner-wishlist-fallback');if(fallback){const bounds=launcher?.getBoundingClientRect(),visible=!!bounds&&bounds.top>=0&&bounds.bottom<=innerHeight&&bounds.left>=0&&bounds.right<=innerWidth;fallback.hidden=visible;document.body.classList.toggle('planner-fallback-active',!visible);}
   const {x,y}=point.current,rail=document.querySelector<HTMLElement>('[data-plan-scroll]');
   if(rail){const b=rail.getBoundingClientRect();if(y>=b.top&&y<=b.bottom&&x>=b.left-8&&x<=b.right+8)rail.scrollLeft+=edgeScroll(x,b.left,b.right)*9*factor;}
   const list=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-planner-course-scroll]');if(list){const b=list.getBoundingClientRect();list.scrollTop+=edgeScroll(y,b.top,b.bottom,30)*7*factor;}
   const windowStep=document.elementFromPoint(x,y)?.closest('.planner-wishlist-fallback')?0:edgeScroll(y,0,innerHeight,35);if(y>=0&&y<=innerHeight&&windowStep)window.scrollBy(0,windowStep*6*factor);
   if(preview.current){preview.current.style.left=Math.max(120,Math.min(innerWidth-120,x))+'px';preview.current.style.top=y+'px';}locate(x,y);frame.current=requestAnimationFrame(tick);
  };frame.current=requestAnimationFrame(tick);
 };

 const end:DragDropEventHandlers['onDragEnd']=event=>{
  const release=event.nativeEvent;if(release instanceof PointerEvent)point.current={x:release.clientX,y:release.clientY};
  if(!event.canceled&&moving.current){locate(point.current.x,point.current.y);const to=target.current,current=latest.current,entry=current.state.entries.find(e=>e.id===moving.current);
   if(snapshot.current!==current.state)current.onNotice('התכנון השתנה בזמן הגרירה. נסו שוב; לא הועבר קורס.');
   else if(entry&&to&&validPlannerDrop(entry,to.location,current.state))current.send({type:'move',id:entry.id,...to});
  }cleanup();
 };
 return <DragDropProvider sensors={sensors} plugins={plugins} onDragStart={start} onDragEnd={end}>
 <DragLifecycle/>{children}<span className="sr-only" role="status" aria-live="polite" ref={live}/>
 {dragId&&state.entries.some(e=>e.id===dragId&&validPlannerDrop(e,'wishlist',state))&&createPortal(<PlannerDropZone as="button" location="wishlist" className="planner-wishlist-fallback drop-valid" hidden><Heart size={18}/>העבר לרצויים</PlannerDropZone>,document.body)}
 {dragId&&createPortal(<div className="planner-drag-overlay" aria-hidden="true"><div className="planner-drag-preview" ref={preview} style={{left:Math.max(120,Math.min(innerWidth-120,point.current.x)),top:point.current.y}}><bdi>{state.entries.find(e=>e.id===dragId)?.courseId}</bdi><span>{state.entries.find(e=>e.id===dragId)?entryCourse(state.entries.find(e=>e.id===dragId)!,index)?.name:'קורס'}</span></div></div>,document.body)}
 </DragDropProvider>;
}
export function PlannerDragItem({entryId,instance,children}:{entryId:string;instance:string;children:ReactNode}){
 const {ref,handleRef,isDragSource}=useDraggable({id:instance+':'+entryId,data:{entryId}});
 const bind=useCallback((node:HTMLDivElement|null)=>{ref(node);handleRef(node?.querySelector('.planner-drag-handle')??null);},[ref,handleRef]);
 return <div ref={bind} className={'planner-drag-item'+(isDragSource?' is-drag-source':'')}>{children}</div>;
}
export function PlannerDropZone({as,location,children,...props}:{as:'section'|'details'|'button';location?:string;children:ReactNode}&HTMLAttributes<HTMLElement>){
 const instance=useId(),{ref}=useDroppable({id:'location:'+location+':'+instance,disabled:!location});const Element=as;
 return <Element {...props} ref={ref} data-drop-location={location}>{children}</Element>;
}
export function PlannerSecondaryList({location,destination,title,count,summaryNote,children}:{location:string;destination:string;title:string;count:number;summaryNote?:ReactNode;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <PlannerDropZone as="details" location={location==='completed'?undefined:destination} className="planner-secondary-list" onToggle={event=>setOpen((event.currentTarget as HTMLDetailsElement).open)}>
 <summary><span>{location==='wishlist'?<Heart size={15}/>:location==='exemptions'?<ShieldCheck size={15}/>:<BookOpen size={15}/>}<strong>{title}</strong><bdi>{count}</bdi></span>{location==='wishlist'&&<small>עניין אישי · לא נספר לתואר</small>}{location==='exemptions'&&<small>{summaryNote??'פטור מקורס מזוהה מוכר גם ללא נקודות'}</small>}{location==='completed'&&<small>היסטוריה אקדמית · משותפת לעץ</small>}</summary>
 {open&&children}
 </PlannerDropZone>;
}

function DragLifecycle(){
 const manager=useDragDropManager();
 useEffect(()=>{const cancel=()=>{if(manager&&!manager.dragOperation.status.idle)void manager.actions.stop({canceled:true});};window.addEventListener('blur',cancel);return()=>window.removeEventListener('blur',cancel);},[manager]);
 return null;
}
