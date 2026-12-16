import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Goes to #section once the page that contains it has loaded, otherwise to the top on each navigation. */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) { if (key !== 'default') window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    // The section may not exist yet while a lazy page loads: try for up to two seconds.
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
      if (el || ++tries > 40) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash, key]);
  return null;
}
