import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Phone, Printer } from 'lucide-react';
import { todayIST } from '../../lib/util';
import { get, post, put, type Detail } from '../api';
import { centreName, day, STATUS_LABELS, when } from '../lib/format';
import { useAction, useLoad } from '../lib/hooks';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import { SlotPicker } from './SlotPicker';
import './AppointmentDetail.css';

const SOURCE_LABELS: Record<string, string> = { web: 'Website', walkin: 'Walk-in', phone: 'Phone' };
const WARRANTY_LABELS: Record<string, string> = { yes: 'Customer says yes (not verified)', no: 'No', unknown: 'Not sure' };

/** Everything about one booking: details, status and customer updates, charges, rescheduling and private notes. */
export function AppointmentDetail() {
  const id = Number(useParams().id);
  const { data: a, error, setData } = useLoad(() => get<Detail>(`/appointments/${id}`), [id]);
  const status = useAction(), note = useAction(), job = useAction(), move = useAction();
  const [newStatus, setNewStatus] = useState('');
  const [moveTo, setMoveTo] = useState({ date: '', time: '', force: false });
  if (!a) return <Loading error={error} />;

  const saveStatus = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, fd = new FormData(f);
    const body = { status: fd.get('status'), note: fd.get('note') || undefined, force: fd.get('force') === 'on' };
    const r = await status.run(() => post<Detail>(`/appointments/${id}/status`, body), 'Status saved. The customer sees it when tracking.');
    if (r) { setData(r); f.reset(); setNewStatus(''); }
  };
  const addNote = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    const r = await note.run(() => post<Detail>(`/appointments/${id}/notes`, { note: new FormData(f).get('note') }), 'Note added');
    if (r) { setData(r); f.reset(); }
  };
  const saveCharges = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), amount = (k: string) => (fd.get(k) === '' ? null : Number(fd.get(k)));
    const r = await job.run(() => put<Detail>(`/appointments/${id}/job`, { estimatedCost: amount('estimatedCost'), finalCharge: amount('finalCharge') }));
    if (r) setData(r);
  };
  const reschedule = async () => {
    const r = await move.run(() => post<Detail>(`/appointments/${id}/reschedule`, moveTo), 'Moved. The customer sees the new time when tracking.');
    if (r) { setData(r); setMoveTo({ date: '', time: '', force: false }); }
  };

  const whatsapp = `https://wa.me/91${a.phone}?text=${encodeURIComponent(`Hello ${a.name}, this is Computer World about your booking ${a.reference}.`)}`;
  const finished = a.status === 'completed' || a.status === 'cancelled';
  // Bringing back a cancelled booking re-checks the slot; staff can override if it has filled up since.
  const reopening = a.status === 'cancelled' && newStatus && newStatus !== 'cancelled';

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <Link to="/admin/appointments" className="link detail__back">← Appointments</Link>
          <h1 className="admin-page__title detail__title">{a.reference} <Badge status={a.status} /></h1>
        </div>
        <div className="admin-buttons no-print">
          <a className="admin-btn admin-btn--line" href={`tel:+91${a.phone}`}><Phone size={18} />Call</a>
          <a className="admin-btn admin-btn--line" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={18} />WhatsApp</a>
          <button className="admin-btn admin-btn--line" onClick={() => print()}><Printer size={18} />Print job card</button>
        </div>
      </div>

      <div className="detail__columns">
        <Card title="Booking">
          <dl className="detail__facts">
            <dt>When</dt><dd>{day(a.date)}, {a.time}</dd>
            <dt>Centre</dt><dd>{centreName(a.centre)}</dd>
            <dt>Service</dt><dd>{a.serviceName}</dd>
            <dt>Customer</dt>
            <dd>{a.name}<br />{a.phone}{a.email && <><br />{a.email}</>}<br /><span className="admin-muted">{a.customerVisits} booking(s) in total</span></dd>
            <dt>Device</dt><dd>{a.deviceType} · {a.brand} {a.model ?? ''}{a.serialNumber && <><br />Serial {a.serialNumber}</>}</dd>
            <dt>Warranty</dt><dd>{WARRANTY_LABELS[a.warranty] ?? WARRANTY_LABELS.unknown}</dd>
            <dt>Problem</dt><dd className="detail__long">{a.problem}</dd>
            {a.customerNotes && <><dt>Customer notes</dt><dd className="detail__long">{a.customerNotes}</dd></>}
            <dt>Source</dt><dd>{SOURCE_LABELS[a.source] ?? a.source} · {when(a.createdAt)}</dd>
          </dl>
        </Card>

        <div className="detail__side no-print">
          <Card title="Change status or send an update">
            <form onSubmit={saveStatus} className="admin-form">
              <LabeledField label="Status">
                <select name="status" className="admin-input" defaultValue={a.status} onChange={(e) => setNewStatus(e.target.value)}>
                  {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </LabeledField>
              <LabeledField label="Message for the customer (shown on the tracking page)"><textarea name="note" maxLength={500} rows={2} className="admin-input" /></LabeledField>
              {reopening && <label className="admin-check"><input type="checkbox" name="force" /> Allow even if the slot is now full</label>}
              <Message msg={status.msg} />
              <button className="admin-btn admin-btn--primary" disabled={status.busy}>Save</button>
            </form>
          </Card>
          <Card title="Charges">
            <form onSubmit={saveCharges} className="charges">
              <LabeledField label="Estimate (₹, customer sees it)"><input name="estimatedCost" type="number" min="0" step="1" defaultValue={a.estimatedCost ?? ''} className="admin-input" /></LabeledField>
              <LabeledField label="Final charge (₹, staff only)"><input name="finalCharge" type="number" min="0" step="1" defaultValue={a.finalCharge ?? ''} className="admin-input" /></LabeledField>
              <button className="admin-btn admin-btn--line" disabled={job.busy}>Save</button>
            </form>
            <div className="charges__message"><Message msg={job.msg} /></div>
          </Card>
        </div>
      </div>

      {!finished && (
        <Card title="Reschedule" className="no-print">
          <div className="admin-form">
            <LabeledField label="New date" className="admin-field--narrow">
              <input type="date" className="admin-input" value={moveTo.date} min={todayIST()} onChange={(e) => setMoveTo({ ...moveTo, date: e.target.value, time: '' })} />
            </LabeledField>
            <SlotPicker centre={a.centre} date={moveTo.date} value={moveTo.time} onChange={(time) => setMoveTo({ ...moveTo, time })} />
            {moveTo.time && <label className="admin-check"><input type="checkbox" checked={moveTo.force} onChange={(e) => setMoveTo({ ...moveTo, force: e.target.checked })} /> Allow overbooking this slot</label>}
            <Message msg={move.msg} />
            <button className="admin-btn admin-btn--primary admin-btn--fit" disabled={!moveTo.time || move.busy} onClick={reschedule}>Move appointment</button>
          </div>
        </Card>
      )}

      <div className="detail__columns">
        <Card title="Updates the customer sees">
          <ol className="history">
            {a.history.map((h, i) => (
              <li key={i} className="history__item">
                <Badge status={h.status} /> <span className="admin-muted">{when(h.at)}{h.by && ` · ${h.by}`}</span>
                {h.note && <p className="history__note">{h.note}</p>}
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Internal notes (never shown to customers)" className="no-print">
          <ol className="notes">
            {a.internalNotes.length === 0 && <li className="admin-muted">No notes yet.</li>}
            {a.internalNotes.map((n) => (
              <li key={n.id} className="notes__item">
                <p className="detail__long">{n.note}</p>
                <p className="notes__meta">{when(n.at)}{n.by && ` · ${n.by}`}</p>
              </li>
            ))}
          </ol>
          <form onSubmit={addNote} className="notes__form">
            <LabeledField label="Add a note"><textarea name="note" required maxLength={2000} rows={2} className="admin-input" /></LabeledField>
            <Message msg={note.msg} />
            <button className="admin-btn admin-btn--line admin-btn--fit" disabled={note.busy}>Add note</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
