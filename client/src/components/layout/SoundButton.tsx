import { useEffect, useRef, useState } from 'react';
import { useLang } from '../../i18n';
import { pauseAmbient, startAmbient, stopAmbient } from '../../lib/ambient';
import './SoundButton.css';

const KEY = 'cw_sound';
const remember = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode: works for this visit */ } };
const wanted = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };

/**
 * Music on/off: a flat line when silent, moving bars when playing. Always off on a first visit.
 * If it was on last time, it comes back with the visitor's first click or key press (browsers allow no sound before that).
 */
export function SoundButton() {
  const { t } = useLang();
  const [on, setOn] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (on) startAmbient(); else stopAmbient();
  }, [on]);
  useEffect(() => {
    const visibility = () => pauseAmbient(document.hidden);
    const first = (e: Event) => {
      removeEventListener('click', first); removeEventListener('keydown', first);
      if (wanted() && !button.current?.contains(e.target as Node)) setOn(true);
    };
    document.addEventListener('visibilitychange', visibility);
    addEventListener('click', first); addEventListener('keydown', first);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      removeEventListener('click', first); removeEventListener('keydown', first);
      stopAmbient();
    };
  }, []);

  return (
    <button ref={button} type="button" aria-pressed={on} aria-label={t.common.music} title={t.common.music}
      onClick={() => { setOn(!on); remember(!on); }} className="sound no-print">
      {[0, 1, 2, 3].map((i) => <i key={i} className="sound__bar" />)}
    </button>
  );
}
