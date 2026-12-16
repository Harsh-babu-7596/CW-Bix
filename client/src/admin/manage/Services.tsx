import { get, patch } from '../api';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import './Services.css';

interface Service { id: number; slug: string; name_en: string; name_hi: string; featured: boolean; enabled: boolean; centres: string[] }

/** Switch services on or off for online booking. */
export function Services() {
  const { data, error, reload } = useLoad(() => get<Service[]>('/services'), []);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const toggle = async (s: Service) => {
    const done = s.enabled ? `${s.name_en} switched off` : `${s.name_en} switched on`;
    if (await act.run(() => patch(`/services/${s.id}`, { enabled: !s.enabled }), done)) reload();
  };
  return (
    <div className="admin-page">
      <h1 className="admin-page__title">Services</h1>
      <p className="admin-muted">A service that is switched off cannot be booked online. Existing bookings are kept.</p>
      <Message msg={act.msg} />
      <Card>
        <ul className="admin-list">
          {data.map((s) => (
            <li key={s.id} className="service-item">
              <span className="service-item__info">
                <span className="service-item__name">{s.name_en}</span>
                <span className="admin-muted" lang="hi">{s.name_hi}</span>
                <span className="service-item__centres">{s.centres.join(', ')}</span>
              </span>
              <button className={`admin-btn ${s.enabled ? 'admin-btn--line' : 'admin-btn--primary'}`} disabled={act.busy} onClick={() => toggle(s)} aria-pressed={s.enabled}>
                {s.enabled ? 'On — switch off' : 'Off — switch on'}
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
