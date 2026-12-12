import {useEffect,useRef,type RefObject} from 'react';
import {registerDismissible} from './dismissal';
/** Register only an open layer. No document listeners are attached per card. */
export function useDismissible(open:boolean,elements:readonly RefObject<HTMLElement|null>[],onDismiss:()=>void,restoreFocus?:()=>void,handlesBack:()=>boolean=()=>false){
 const latest=useRef({elements,onDismiss,restoreFocus,handlesBack});latest.current={elements,onDismiss,restoreFocus,handlesBack};
 useEffect(()=>{if(!open)return;return registerDismissible({handlesBack:()=>latest.current.handlesBack(),elements:()=>latest.current.elements.map(e=>e.current),dismiss:keyboard=>{const value=latest.current;value.onDismiss();if(keyboard){if(value.restoreFocus)value.restoreFocus();else value.elements[0]?.current?.focus({preventScroll:true});}}});},[open]);
}
