import {useEffect, useState} from 'react';

export const MOBILE_LAYOUT_QUERY = '(max-width: 760px), (max-width: 1100px) and (max-height: 500px)';

/** Shared compact presentation: phones and wide, short touch-sized workspaces. */
export function useMobileLayout() {
  const [mobile, setMobile] = useState(() => typeof window!=='undefined'&&window.matchMedia(MOBILE_LAYOUT_QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE_LAYOUT_QUERY);
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return mobile;
}
