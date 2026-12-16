import { useLang } from '../../i18n';
import './LangSwitch.css';

/** EN / हिं toggle. The choice is remembered in the browser (see i18n/index.tsx). */
export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.nav.language} className="lang-switch">
      {(['en', 'hi'] as const).map((l) => (
        <button key={l} lang={l} onClick={() => setLang(l)} aria-pressed={lang === l} className="lang-switch__option">
          {l === 'en' ? 'EN' : 'हिं'}
        </button>
      ))}
    </div>
  );
}
