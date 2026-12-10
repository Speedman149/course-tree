let leases=0,freezes=0,previous='';
let frozen:{position:string;top:string;left:string;width:string;x:number;y:number}|null=null;
/** Nested sheets/dialogs release independently, including the tree drawer's position lock. */
export function lockOverlayScroll(freeze=false){
 const body=document.body;
 if(leases===0)previous=body.style.overflow;
 leases++;body.style.overflow='hidden';
 if(freeze){if(freezes===0){frozen={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,x:scrollX,y:scrollY};Object.assign(body.style,{position:'fixed',top:`${-scrollY}px`,left:`${-scrollX}px`,width:'100%'});}freezes++;}
 let released=false;
 return ()=>{if(released)return;released=true;if(freeze&&--freezes===0&&frozen){const {x,y,...styles}=frozen;Object.assign(body.style,styles);window.scrollTo(x,y);frozen=null;}leases--;if(leases===0)body.style.overflow=previous;};
}
