import {lazy, StrictMode, Suspense, useEffect, useState} from 'react';
import {installDismissal} from './lib/dismissal';
import {isSharedPreview,type AppRoute} from './lib/navigation';
import SharedPreviewShell from './components/SharedPreviewShell';
import {StaticPublicPage} from './components/PublicContent';
const SharedPlanPreview=lazy(()=>import('./components/SharedPlanPreview'));
const InteractiveApplication=lazy(()=>import('./InteractiveApplication'));
function Bootstrap({initialRoute}:{initialRoute:AppRoute|'preview'}){
 useEffect(()=>installDismissal(),[]);
 const [hydrated,setHydrated]=useState(false),[preview,setPreview]=useState(initialRoute==='preview');
 useEffect(()=>{const update=()=>setPreview(isSharedPreview(window.location));update();window.addEventListener('popstate',update);window.addEventListener('hashchange',update);return()=>{window.removeEventListener('popstate',update);window.removeEventListener('hashchange',update);};},[]);
 useEffect(()=>setHydrated(true),[]);
 const initial=initialRoute==='preview'?<SharedPreviewShell/>:<StaticPublicPage route={initialRoute}/>;
 return hydrated?<Suspense fallback={initial}>{preview?<SharedPlanPreview/>:<InteractiveApplication/>}</Suspense>:initial;
}
/** Identical server/first-client tree; the existing application takes over in matching chrome. */
export default function ApplicationRoot({initialRoute}:{initialRoute:AppRoute|'preview'}){
 return <StrictMode><Bootstrap initialRoute={initialRoute}/></StrictMode>;
}
