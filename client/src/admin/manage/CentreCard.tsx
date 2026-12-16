import { useState, type FormEvent } from 'react';
import { patch, put } from '../api';
import { useAction } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Message } from '../ui/Message';
import './Centres.css';

export interface Hours { weekday: number; closed: boolean; opens: string | null; closes: string | null }
export interface Centre {
  id: number; slug: string; name_en: string; name_hi: string; address_en: string | null; address_hi: string | null; phone: string | null; maps_url: string | null;
  authorization_note: string | null; hours_confirmed: boolean; enabled: boolean; slot_minutes: number; slot_capacity: number; hours: Hours[];
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SLOT_LENGTHS = [15, 20, 30, 45, 60, 90, 120];

/** One centre: contact details and booking rules (saved together), then the weekly opening hours (saved separately). */
export function CentreCard({ centre: c, onSaved }: { centre: Centre; onSaved: () => void }) {
  const info = useAction(), hrs = useAction();
  const [hours, setHours] = useState<Hours[]>(() =>
    DAYS.map((_, i) => c.hours.find((h) => h.weekday === i) ?? { weekday: i, closed: true, opens: null, closes: null }));

  const saveInfo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = {
      name_en: f.name_en, name_hi: f.name_hi, address_en: f.address_en, address_hi: f.address_hi, phone: f.phone, maps_url: f.maps_url,
      authorization_note: f.authorization_note, slot_minutes: Number(f.slot_minutes), slot_capacity: Number(f.slot_capacity),
      hours_confirmed: f.hours_confirmed === 'on', enabled: f.enabled === 'on',
    };
    if (await info.run(() => patch(`/centres/${c.id}`, body))) onSaved();
  };
  const saveHours = async () => { if (await hrs.run(() => put(`/centres/${c.id}/hours`, hours))) onSaved(); };
  const setDay = (i: number, h: Partial<Hours>) => setHours(hours.map((x, j) => (j === i ? { ...x, ...h } : x)));
  // Unticking "Closed" fills in the usual shop hours as a starting point.
  const toggleClosed = (i: number, closed: boolean) => setDay(i, {
    closed, opens: closed ? null : hours[i].opens ?? '10:30', closes: closed ? null : hours[i].closes ?? '20:30',
  });

  return (
    <Card title={c.name_en}>
      <form onSubmit={saveInfo} className="admin-form admin-form--2">
        <LabeledField label="Name (English)"><input name="name_en" required defaultValue={c.name_en} className="admin-input" /></LabeledField>
        <LabeledField label="Name (Hindi)"><input name="name_hi" required defaultValue={c.name_hi} className="admin-input" lang="hi" /></LabeledField>
        <LabeledField label="Address (English)"><input name="address_en" defaultValue={c.address_en ?? ''} className="admin-input" /></LabeledField>
        <LabeledField label="Address (Hindi)"><input name="address_hi" defaultValue={c.address_hi ?? ''} className="admin-input" lang="hi" /></LabeledField>
        <LabeledField label="Phone"><input name="phone" defaultValue={c.phone ?? ''} className="admin-input" /></LabeledField>
        <LabeledField label="Google Maps link (https)"><input name="maps_url" type="url" defaultValue={c.maps_url ?? ''} className="admin-input" /></LabeledField>
        <LabeledField label="Authorisation wording (only what your agreement allows)" className="admin-span-all">
          <input name="authorization_note" maxLength={200} defaultValue={c.authorization_note ?? ''} className="admin-input" />
        </LabeledField>
        <LabeledField label="Minutes per slot">
          <select name="slot_minutes" defaultValue={c.slot_minutes} className="admin-input">{SLOT_LENGTHS.map((n) => <option key={n}>{n}</option>)}</select>
        </LabeledField>
        <LabeledField label="Bookings per slot"><input name="slot_capacity" type="number" min="1" max="50" defaultValue={c.slot_capacity} className="admin-input" /></LabeledField>
        <label className="admin-check"><input type="checkbox" name="hours_confirmed" defaultChecked={c.hours_confirmed} /> Hours are confirmed (show them publicly)</label>
        <label className="admin-check"><input type="checkbox" name="enabled" defaultChecked={c.enabled} /> Accept bookings</label>
        <div className="admin-save-row admin-span-all"><button className="admin-btn admin-btn--primary" disabled={info.busy}>Save details</button><Message msg={info.msg} /></div>
      </form>

      <h3 className="hours__title">Opening hours (used for booking slots)</h3>
      <div className="hours">
        {hours.map((h, i) => (
          <div key={i} className="hours__day">
            <span className="hours__name">{DAYS[i]}</span>
            <label className="hours__closed"><input type="checkbox" checked={h.closed} onChange={(e) => toggleClosed(i, e.target.checked)} />Closed</label>
            <input type="time" aria-label={`${DAYS[i]} opens`} disabled={h.closed} value={h.opens ?? ''} onChange={(e) => setDay(i, { opens: e.target.value })} className="admin-input hours__time" />
            <input type="time" aria-label={`${DAYS[i]} closes`} disabled={h.closed} value={h.closes ?? ''} onChange={(e) => setDay(i, { closes: e.target.value })} className="admin-input hours__time" />
          </div>
        ))}
      </div>
      <div className="admin-save-row hours__save"><button className="admin-btn admin-btn--line" disabled={hrs.busy} onClick={saveHours}>Save hours</button><Message msg={hrs.msg} /></div>
    </Card>
  );
}
