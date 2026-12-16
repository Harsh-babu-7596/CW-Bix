import type { FormEvent } from 'react';
import { del, get, post } from '../api';
import { day } from '../lib/format';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import { CentreCard, type Centre } from './CentreCard';
import './Centres.css';

interface Blocked { id: number; date: string; reason: string | null; centre: string | null }

/** Holidays for one or all centres, then a card per centre. */
export function Centres() {
  const { data, error, reload } = useLoad(() => Promise.all([get<Centre[]>('/centres'), get<Blocked[]>('/blocked-dates')]), []);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const [centres, blocked] = data;

  const addHoliday = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, fd = Object.fromEntries(new FormData(f)) as Record<string, string>;
    const r = await act.run(() => post<{ existingBookings: number }>('/blocked-dates', { date: fd.date, centre: fd.centre || null, reason: fd.reason }), 'Holiday added');
    if (!r) return;
    // Bookings already on that day are kept; staff decide whether to move or cancel them.
    if (r.existingBookings) alert(`${r.existingBookings} booking(s) already exist on that day. Open Appointments to move or cancel them.`);
    f.reset(); reload();
  };
  const removeHoliday = async (id: number) => { if (await act.run(() => del(`/blocked-dates/${id}`), 'Removed')) reload(); };

  return (
    <div className="admin-page">
      <h1 className="admin-page__title">Centres & hours</h1>
      <Card title="Holidays and closed days">
        <form onSubmit={addHoliday} className="holiday-form">
          <LabeledField label="Date"><input name="date" type="date" required className="admin-input" /></LabeledField>
          <LabeledField label="Centre">
            <select name="centre" className="admin-input"><option value="">All centres</option>{centres.map((c) => <option key={c.id} value={c.slug}>{c.name_en}</option>)}</select>
          </LabeledField>
          <LabeledField label="Reason (optional)"><input name="reason" maxLength={150} className="admin-input" /></LabeledField>
          <button className="admin-btn admin-btn--primary" disabled={act.busy}>Add</button>
        </form>
        <div className="holidays__message"><Message msg={act.msg} /></div>
        <ul className="admin-list holidays">
          {blocked.length === 0 && <li className="admin-muted">No upcoming holidays.</li>}
          {blocked.map((b) => (
            <li key={b.id} className="holidays__item">
              <span>{day(b.date)} · {b.centre ?? 'All centres'}{b.reason && ` · ${b.reason}`}</span>
              <button className="admin-btn admin-btn--line" onClick={() => removeHoliday(b.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </Card>
      {centres.map((c) => <CentreCard key={c.id} centre={c} onSaved={reload} />)}
    </div>
  );
}
