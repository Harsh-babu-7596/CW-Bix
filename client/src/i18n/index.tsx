import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { L } from '../config/business';
import { en, type Dict } from './en';
import { hi } from './hi';

export type Lang = 'en' | 'hi';
const KEY = 'cw_lang';

export function storedLang(): Lang {
  try { return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en'; } catch { return 'en'; }
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: Dict; tr: (l: L) => string }
const LangContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: en, tr: (l) => l.en });

export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem(KEY, lang); } catch { /* private mode: the choice lasts for this visit */ }
  }, [lang]);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: lang === 'hi' ? hi : en, tr: (l) => l[lang] }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
export const useLang = () => useContext(LangContext);
