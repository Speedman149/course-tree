import {useEffect,useRef} from 'react';
import {useMobileLayout} from './use-mobile-layout';

type Task={id:symbol;close:()=>void;allowBack?:()=>boolean};
const tasks:Task[]=[];
const owner='branchquest-mobile-tasks-'+Math.random().toString(36).slice(2);
let depth=0,pending=false,scheduled=false,baseURL='';
let navigateAfterPop:(()=>void)|null=null;
const marker=()=>({...(history.state??{}),branchquestTask:{owner,depth}});
function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;flush();});}
function flush(){
 if(pending)return;
 if(tasks.length&&depth===0)baseURL=location.href;
 if(depth&&location.href!==baseURL)baseURL=location.href;
 if(tasks.length<depth){pending=true;history.go(tasks.length-depth);return;}
 while(depth<tasks.length){depth++;history.pushState(marker(),'',location.href);}
 if(depth)history.replaceState(marker(),'',location.href);
}
if(typeof window!=='undefined')window.addEventListener('popstate',event=>{
 const data=event.state?.branchquestTask;
 const next=data?.owner===owner?data.depth:0;
 if(pending){pending=false;depth=next;event.stopImmediatePropagation();if(location.href!==baseURL)history.replaceState(event.state,'',baseURL);if(navigateAfterPop){const navigate=navigateAfterPop;navigateAfterPop=null;navigate();}else schedule();return;}
 if(!depth)return;
 if(next>=depth)return;
 const top=tasks.at(-1);
 event.stopImmediatePropagation();
 if(top?.allowBack&&!top.allowBack()){pending=true;history.go(depth-next);return;}
 if(location.href!==baseURL)history.replaceState(event.state,'',baseURL);depth=next;top?.close();
},true);

if(typeof window!=='undefined')window.addEventListener('branchquest:task-navigate',event=>{
 if(!depth||pending)return;
 const detail=(event as CustomEvent<{url:string;state:Record<string,unknown>}>).detail;
 if(!detail||typeof detail.url!=='string')return;
 try{if(new URL(detail.url).origin!==location.origin)return;}catch{return;}
 event.preventDefault();
 navigateAfterPop=()=>{history.pushState(detail.state,'',detail.url);window.dispatchEvent(new PopStateEvent('popstate'));};
 pending=true;for(const task of [...tasks].reverse())task.close();history.go(-depth);
});

/** One history entry per mobile task layer, never per field, tile or course selection.
 * Replacing a surface in the same React commit replaces its entry at the same depth. */
export function useTaskNavigation(open:boolean,onClose:()=>void,allowBack?:()=>boolean){
 const mobile=useMobileLayout(),latest=useRef({onClose,allowBack});latest.current={onClose,allowBack};
 useEffect(()=>{if(!mobile||!open)return;const task:Task={id:Symbol(),close:()=>latest.current.onClose(),allowBack:()=>latest.current.allowBack?.()??true};tasks.push(task);schedule();return()=>{const at=tasks.indexOf(task);if(at>=0)tasks.splice(at,1);schedule();};},[mobile,open]);
}
