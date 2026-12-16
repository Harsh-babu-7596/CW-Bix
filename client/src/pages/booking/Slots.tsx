import { useEffect, useState } from 'react';
import type { CentreId } from '../../config/business';
import { useLang } from '../../i18n';
import { api, type Availability } from '../../lib/api';
import { formatTime } from '../../lib/util';
import { ReachUs } from '../../components/common/ReachUs';
import './Slots.css';

/**
 * Free times for one centre and day, straight from the server.
 * `refresh` changes after a "slot just taken" error, to load the times again.
 */
export function Slots({ centre, date, time, onPick, refresh }: {
  centre: CentreId; date: string; time: string; onPick: (t: string) => void; refresh: number;
}) {
  const { t } = useLang();
  const [state, setState] = useState<{ key: string; data?: Availability; failed?: boolean }>({ key: '' });
  const [attempt, setAttempt] = useState(0);
  const key = `${centre}|${date}|${attempt}|${refresh}`;

  useEffect(() => {
    if (!date) return;
    let live = true;
    api.availability(centre, date).then((data) => live && setState({ key, data }), () => live && setState({ key, failed: true }));
    return () => { live = false; };
  }, [centre, date, key]);

  if (!date) return <p className="slots__hint">{t.booking.pickDate}</p>;

  if (state.key !== key) {
    return (
      <div role="status" aria-label={t.common.loading} className="slots">
        {Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton slots__placeholder" />)}
      </div>
    );
  }

  if (state.failed) {
    return (
      <div role="alert" className="slots__offline">
        <p className="slots__offline-title">{t.booking.offlineTitle}</p>
        <p>{t.booking.offlineText}</p>
        <ReachUs centre={centre} message={t.wa.messages.appointment} />
        <button type="button" className="link slots__retry" onClick={() => setAttempt(attempt + 1)}>{t.common.retry}</button>
      </div>
    );
  }

  const { closed, slots } = state.data!;
  if (closed) return <p role="status" className="slots__notice">{t.booking.closed}</p>;
  if (!slots.some((s) => s.available)) return <p role="status" className="slots__notice">{t.booking.noSlots}</p>;

  return (
    <div className="slots">
      {slots.map((s) => (
        <button type="button" key={s.time} disabled={!s.available} aria-pressed={s.time === time} onClick={() => onPick(s.time)}
          className={s.available ? 'choice choice--narrow' : 'slots__full'}>
          {formatTime(s.time)}{!s.available && <span className="sr-only"> ({t.booking.full})</span>}
        </button>
      ))}
    </div>
  );
}
