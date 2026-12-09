let leases=0;
let previous='';
/** Nested sheets/dialogs may unmount together; release order must not leave scrolling locked. */
export function lockOverlayScroll(){
 if(leases===0)previous=document.body.style.overflow;
 leases++;document.body.style.overflow='hidden';
 let released=false;
 return ()=>{if(released)return;released=true;leases--;if(leases===0)document.body.style.overflow=previous;};
}
