import { useEffect, useState } from 'react';

/**
 * Light / dark mode. The choice is stored in the browser; with no stored choice the device setting is used.
 * The theme is applied as data-theme on <html>; colours switch through the tokens in styles/theme.css.
 * index.html sets it before the first paint (inline script), so there is no flash of the wrong theme.
 */
export type Theme = 'light' | 'dark';
const KEY = 'cw_theme';
/** Browser bar colour per theme: the header background. */
const BAR = { light: '#ffffff', dark: '#0f172a' } as const;

const stored = (): Theme | null => {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch { return null; }
};
const current = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function applyTheme(theme: Theme, remember: boolean) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
  if (remember) { try { localStorage.setItem(KEY, theme); } catch { /* private mode: works for this visit */ } }
}

/** Current theme and a toggle. Starts as 'light' (like the prerendered HTML) and corrects itself after hydration. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    setTheme(current());
    // Until the visitor chooses, follow the device when it switches (for example at sunset).
    const media = matchMedia('(prefers-color-scheme: dark)');
    const follow = (e: MediaQueryListEvent) => {
      if (stored()) return;
      const next: Theme = e.matches ? 'dark' : 'light';
      applyTheme(next, false);
      setTheme(next);
    };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);
  const toggle = () => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    setTheme(next);
  };
  return { theme, toggle };
}
