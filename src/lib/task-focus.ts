/** Restore task focus after the enclosing layer becomes interactive again. */
export function restoreTaskFocus(previous:HTMLElement|null){requestAnimationFrame(()=>{
 const active=document.activeElement as HTMLElement|null;
 // A user may already have focused the next task before this frame runs.
 if(active&&active!==document.body&&active!==previous&&active.isConnected&&active.getClientRects().length&&!active.closest('[inert],[aria-hidden="true"]'))return;
 if(previous?.isConnected&&previous!==document.body&&previous.getClientRects().length&&!previous.closest('[inert],[aria-hidden="true"]')){previous.focus({preventScroll:true});return;}
 document.querySelector<HTMLElement>('[data-mobile-more]')?.focus({preventScroll:true});
});}
