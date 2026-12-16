import { useEffect } from 'react';

/** Admin pages get their own browser-tab title and are never indexed by search engines. */
export function useAdminHead() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Admin | Computer World';
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.append(meta);
    return () => { document.title = prev; meta.remove(); };
  }, []);
}
