import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { centreIds, type CentreId } from '../../config/business';
import { deviceTypes, services } from '../../config/services';
import { post, type Detail } from '../api';
import { centreName } from '../lib/format';
import { useAction } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Message } from '../ui/Message';
import { SlotPicker } from './SlotPicker';

type Source = 'walkin' | 'phone';
const noTime = { date: '', time: '', force: false };

/**
 * Staff booking: a walk-in (device handed over now; time optional, always recorded)
 * or a phone booking (needs a date and time, like an online booking).
 */
export function NewAppointment() {
  const navigate = useNavigate();
  const save = useAction();
  const [centre, setCentre] = useState<CentreId>('computer-world');
  const [device, setDevice] = useState('');
  const [slot, setSlot] = useState(noTime);
  const [source, setSource] = useState<Source>('walkin');
  const offered = services.filter((s) => s.centres.includes(centre) && (!device || (s.devices as string[]).includes(device)));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = {
      centre, source, deviceType: fd.deviceType, brand: fd.brand, model: fd.model, serialNumber: fd.serialNumber, service: fd.service,
      problem: fd.problem, warranty: fd.warranty, name: fd.name, phone: fd.phone, email: fd.email, notes: fd.notes,
      ...(source === 'phone' || slot.date ? slot : {}),
    };
    const r = await save.run(() => post<Detail>('/appointments', body), 'Booked');
    if (r) navigate(`/admin/appointments/${r.id}`);
  };

  return (
    <form onSubmit={submit} className="admin-page">
      <h1 className="admin-page__title">New booking</h1>
      <Card>
        <div className="admin-form admin-form--3">
          <LabeledField label="Type">
            <select className="admin-input" value={source} onChange={(e) => setSource(e.target.value as Source)}>
              <option value="walkin">Walk-in (device received now)</option><option value="phone">Phone booking</option>
            </select>
          </LabeledField>
          <LabeledField label="Centre">
            <select className="admin-input" value={centre} onChange={(e) => { setCentre(e.target.value as CentreId); setSlot(noTime); }}>
              {centreIds.map((c) => <option key={c} value={c}>{centreName(c)}</option>)}
            </select>
          </LabeledField>
        </div>
      </Card>
      <Card title="Customer">
        <div className="admin-form admin-form--3">
          <LabeledField label="Name"><input name="name" required minLength={2} maxLength={100} className="admin-input" /></LabeledField>
          <LabeledField label="Mobile (10 digits)"><input name="phone" required inputMode="tel" pattern="(\+91|0)?[6-9][0-9]{9}" className="admin-input" /></LabeledField>
          <LabeledField label="Email (optional)"><input name="email" type="email" className="admin-input" /></LabeledField>
        </div>
      </Card>
      <Card title="Device">
        <div className="admin-form admin-form--3">
          <LabeledField label="Device">
            <select name="deviceType" required className="admin-input" value={device} onChange={(e) => setDevice(e.target.value)}>
              <option value="">Choose</option>{deviceTypes.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </LabeledField>
          <LabeledField label="Service">
            <select name="service" required className="admin-input"><option value="">Choose</option>{offered.map((s) => <option key={s.slug} value={s.slug}>{s.name.en}</option>)}</select>
          </LabeledField>
          <LabeledField label="Warranty">
            <select name="warranty" className="admin-input"><option value="unknown">Not sure</option><option value="yes">Customer says yes</option><option value="no">No</option></select>
          </LabeledField>
          {/* key: the default brand changes with the centre */}
          <LabeledField label="Brand"><input name="brand" required maxLength={60} defaultValue={centre === 'epson' ? 'Epson' : centre === 'hp' ? 'HP' : ''} key={centre} className="admin-input" /></LabeledField>
          <LabeledField label="Model"><input name="model" maxLength={80} className="admin-input" /></LabeledField>
          <LabeledField label="Serial number"><input name="serialNumber" maxLength={80} className="admin-input" /></LabeledField>
          <LabeledField label="Problem" className="admin-span-all"><textarea name="problem" required minLength={2} maxLength={1000} rows={3} className="admin-input" /></LabeledField>
          <LabeledField label="Notes" className="admin-span-all"><textarea name="notes" maxLength={500} rows={2} className="admin-input" /></LabeledField>
        </div>
      </Card>
      <Card title={source === 'walkin' ? 'Time (leave empty for now)' : 'Appointment time'}>
        <div className="admin-form">
          <LabeledField label="Date" className="admin-field--narrow">
            <input type="date" className="admin-input" value={slot.date} required={source === 'phone'} onChange={(e) => setSlot({ ...slot, date: e.target.value, time: '' })} />
          </LabeledField>
          <SlotPicker centre={centre} date={slot.date} value={slot.time} onChange={(time) => setSlot({ ...slot, time })} />
          {slot.time && <label className="admin-check"><input type="checkbox" checked={slot.force} onChange={(e) => setSlot({ ...slot, force: e.target.checked })} /> Allow overbooking this slot</label>}
        </div>
      </Card>
      <Message msg={save.msg} />
      <button className="admin-btn admin-btn--primary admin-btn--fit" disabled={save.busy || (Boolean(slot.date) && !slot.time)}>{save.busy ? 'Saving…' : 'Create booking'}</button>
    </form>
  );
}
