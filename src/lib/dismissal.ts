import {taskLayerCount,topTaskElement} from './task-layers';
type Layer={elements:()=>readonly (HTMLElement|null)[];dismiss:(keyboard:boolean)=>void;handlesBack?:()=>boolean};
const layers=new Set<Layer>();
const menuSelector='details[data-dismiss-menu]';
const inside=(layer:Layer,target:Node)=>layer.elements().some(e=>e===target||e?.contains(target));
function nativeMenus(){return [...document.querySelectorAll<HTMLDetailsElement>(menuSelector)].filter(e=>e.open);}
function closeMenu(menu:HTMLDetailsElement,keyboard=false){menu.open=false;if(keyboard)menu.querySelector<HTMLElement>(':scope>summary')?.focus({preventScroll:true});}
function outside(target:Node,except?:Layer,protectDescendants=false){for(const menu of nativeMenus())if(!menu.contains(target)&&!(protectDescendants&&target.contains(menu))&&!(topTaskElement()?.contains(target)&&!topTaskElement()?.contains(menu)))closeMenu(menu);for(const layer of [...layers])if(layer!==except&&!inside(layer,target)&&!(topTaskElement()?.contains(target)&&!layer.elements().some(el=>el&&topTaskElement()?.contains(el))))layer.dismiss(false);}
export function registerDismissible(layer:Layer){const trigger=layer.elements().find(Boolean);if(trigger)outside(trigger,layer,true);layers.add(layer);return()=>{layers.delete(layer);};}
/** One document controller handles active floating layers and explicit temporary
 * details menus, including portals. Disclosure panels and modal forms are excluded. */
export function installDismissal(){
 const pointer=(event:Event)=>{if(event.target instanceof Node)outside(event.target);};
 const toggle=(event:Event)=>{const menu=event.target;if(!(menu instanceof HTMLDetailsElement)||!menu.matches(menuSelector)||!menu.open)return;for(const other of nativeMenus())if(other!==menu&&!other.contains(menu)&&!menu.contains(other))closeMenu(other);for(const layer of [...layers])if(!inside(layer,menu))layer.dismiss(false);};
 let clickDepth=0;const beforeClick=()=>{clickDepth=taskLayerCount();};
 const click=(event:MouseEvent)=>{const target=event.target;if(!(target instanceof Element)||!target.closest('button,a'))return;const menu=target.closest<HTMLDetailsElement>(menuSelector);if(menu)queueMicrotask(()=>{if(taskLayerCount()<=clickDepth)closeMenu(menu,event.detail===0);});};
 const escape=(event:KeyboardEvent)=>{if(event.key!=='Escape'||event.defaultPrevented)return;const target=event.target,top=topTaskElement();if(top?.matches('[aria-modal="true"]')||top?.querySelector('[aria-modal="true"]')||target instanceof Element&&target.closest('[aria-modal="true"]'))return;const nested=target instanceof Element?target.closest<HTMLDetailsElement>(menuSelector+'[open]'):null;if(nested){event.preventDefault();closeMenu(nested,true);return;}const layer=[...layers].at(-1);if(layer){event.preventDefault();layer.dismiss(true);return;}const menu=nativeMenus().at(-1);if(menu){event.preventDefault();closeMenu(menu,true);}};
 // A held mobile panel owns its Back entry. Closing it here first would pop twice.
 const navigate=(event:Event)=>{for(const menu of nativeMenus())closeMenu(menu);for(const layer of [...layers])if(event.type!=='popstate'||!layer.handlesBack?.())layer.dismiss(false);};
 document.addEventListener('click',beforeClick,true);document.addEventListener('pointerdown',pointer,true);document.addEventListener('focusin',pointer);document.addEventListener('toggle',toggle,true);document.addEventListener('click',click);document.addEventListener('keydown',escape);window.addEventListener('popstate',navigate);window.addEventListener('hashchange',navigate);
 return()=>{document.removeEventListener('click',beforeClick,true);document.removeEventListener('pointerdown',pointer,true);document.removeEventListener('focusin',pointer);document.removeEventListener('toggle',toggle,true);document.removeEventListener('click',click);document.removeEventListener('keydown',escape);window.removeEventListener('popstate',navigate);window.removeEventListener('hashchange',navigate);};
}
