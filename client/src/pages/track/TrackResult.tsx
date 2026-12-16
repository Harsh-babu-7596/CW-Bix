import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { centres } from '../../config/business';
import { serviceBySlug } from '../../config/services';
import { useLang } from '../../i18n';
import { statuses, type Status, type Tracking } from '../../lib/api';
import { formatDate, formatDateTime, formatTime } from '../../lib/util';
import { ReachUs } from '../../components/common/ReachUs';
import './TrackResult.css';

/** Status timeline on the left, the shop's messages on the right. */
export function TrackResult({ data, onReset }: { data: Tracking; onReset: () => void }) {
  const { t, tr, lang } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const at = statuses.indexOf(data.status), cancelled = data.status === 'cancelled';
  const seen = new Set<Status>(data.updates.map((u) => u.status));
  // The two waiting stages only appear if this repair actually went through them.
  const line = statuses.filter((s) => s !== 'cancelled' && (!s.startsWith('awaiting') || s === data.status || seen.has(s)));
  const service = serviceBySlug(data.service);

  return (
    <div className="track-result">
      <p className="track-result__label">{t.track.current}</p>
      <h2 ref={heading} tabIndex={-1} className="track-result__status">{t.track.statuses[data.status]}</h2>
      <p className="track-result__device">{data.reference}: {data.brand} {t.booking.devices[data.deviceType]}{service && `, ${tr(service.name)}`}</p>
      <p className="track-result__when">{tr(centres[data.centre].name)}, {formatDate(data.date, lang)}, {formatTime(data.time)}</p>
      {data.estimatedCost != null && (
        <p className="track-result__estimate">
          {t.track.estimate}: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(data.estimatedCost)}
        </p>
      )}
      <div className="track-result__columns">
        {cancelled ? (
          <div className="track-result__cancelled">
            <p>{t.track.cancelled}</p>
            <ReachUs centre={data.centre} message={`${t.wa.messages.appointment} (${data.reference})`} />
          </div>
        ) : (
          <ol>
            {line.map((s, i) => {
              const passed = statuses.indexOf(s) < at || data.status === 'completed', now = s === data.status;
              // A completed repair is both done and current: done decides the dot, current the bold label.
              const state = [passed && 'is-done', now && 'is-now', !passed && !now && 'is-todo'].filter(Boolean).join(' ');
              return (
                <li key={s} aria-current={now ? 'step' : undefined} className={`timeline-step ${state}`}>
                  {i < line.length - 1 && <i aria-hidden className={`timeline-step__line${passed && !now ? ' is-filled' : ''}`} />}
                  <span className="timeline-step__dot">{passed && <Check size={17} />}</span>
                  <span className="timeline-step__name">{t.track.statuses[s]}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div>
          <h3>{t.track.history}</h3>
          <ul className="track-updates">
            {[...data.updates].reverse().map((u, i) => (
              <li key={i} className="track-update">
                <p className="track-update__status">{t.track.statuses[u.status]}</p>
                {u.note && <p>{u.note}</p>}
                <p className="track-update__time">{formatDateTime(u.at, lang)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button className="btn btn-line track-result__again" onClick={onReset}>{t.track.again}</button>
    </div>
  );
}
