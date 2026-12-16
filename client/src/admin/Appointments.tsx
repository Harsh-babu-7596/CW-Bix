import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Download, MessageCircle, Phone, Printer } from 'lucide-react';
import { get, post, put, type Detail, type Page, type Row } from './api';
import { Badge, btnLine, btnPrimary, Card, centreName, day, deviceList, inp, L, Loading, Msg, serviceList, STATUS, useAction, useLoad, when } from './ui';
import { centreIds, type CentreId } from '../config/business';
import { todayIST } from '../lib/util';

const FILTERS = ['q', 'status', 'centre', 'from', 'to', 'page'] as const;

export function Appointments() {
  const [params, setParams] = useSearchParams();
  const qs = new URLSearchParams(FILTERS.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : []))).toString();
  const { data, error } = useLoad(() => get<Page<Row>>(`/appointments?${qs}`), [qs]);
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p); };
  const page = Number(params.get('page') || 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Appointments</h1>
        <div className="flex gap-2">
          <a className={btnLine} href={`/api/admin/appointments.csv?${qs}`} download><Download size={18} />CSV</a>
          <Link className={btnPrimary} to="/admin/new">New booking</Link>
        </div>
      </div>
      <Card>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => { e.preventDefault(); set('q', String(new FormData(e.currentTarget).get('q') ?? '').trim()); }}>
          <L label="Search" className="lg:col-span-2"><input name="q" defaultValue={params.get('q') ?? ''} placeholder="Reference, name, mobile, model" className={inp} type="search" /></L>
          <L label="Status"><select className={inp} value={params.get('status') ?? ''} onChange={(e) => set('status', e.target.value)}>
            <option value="">All</option><option value="open">Not finished</option><option value="active">In workshop</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></L>
          <L label="Centre"><select className={inp} value={params.get('centre') ?? ''} onChange={(e) => set('centre', e.target.value)}>
            <option value="">All</option>{centreIds.map((c) => <option key={c} value={c}>{centreName(c)}</option>)}
          </select></L>
          <div className="grid grid-cols-2 gap-2">
            <L label="From"><input type="date" className={inp} value={params.get('from') ?? ''} onChange={(e) => set('from', e.target.value)} /></L>
            <L label="To"><input type="date" className={inp} value={params.get('to') ?? ''} onChange={(e) => set('to', e.target.value)} /></L>
          </div>
        </form>
      </Card>
      {!data ? <Loading error={error} /> : (
        <Card title={`${data.total} found`}>
          {data.items.length === 0 ? <p className="text-muted">No appointments match.</p> : (
            <ul className="divide-y divide-line">
              {data.items.map((a) => (
                <li key={a.id}>
                  <Link to={`/admin/appointments/${a.id}`} className="grid gap-1 py-3 hover:bg-mist sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                    <span><span className="block font-semibold">{day(a.date)}</span><span className="text-muted">{a.time} · {a.reference}</span></span>
                    <span><span className="block font-semibold">{a.name} <span className="font-normal text-muted">{a.phone}</span></span><span className="text-muted">{a.brand} {a.model ?? ''} · {a.serviceName} · {centreName(a.centre)}</span></span>
                    <Badge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <button className={btnLine} disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button className={btnLine} disabled={page >= pages} onClick={() => set('page', String(page + 1))}>Next</button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

interface Slot { time: string; available: boolean; booked: number; capacity: number; past: boolean }

/** Times for one day at one centre, with how full each is. Staff may pick a full slot only by ticking "allow overbooking". */
function SlotPicker({ centre, date, value, onChange }: { centre: string; date: string; value: string; onChange: (t: string) => void }) {
  const { data, error } = useLoad(() => get<{ closed: boolean; slots: Slot[] }>(`/availability?centre=${centre}&date=${date}`), [centre, date]);
  if (!date) return null;
  if (!data) return <Loading error={error} />;
  if (data.closed) return <p className="text-muted">Closed on this day.</p>;
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Time">
      {data.slots.map((s) => (
        <button type="button" key={s.time} role="radio" aria-checked={value === s.time} onClick={() => onChange(s.time)}
          className={`min-h-11 rounded-lg border px-3 text-[0.95rem] ${value === s.time ? 'border-electric bg-electric text-white' : s.booked >= s.capacity ? 'border-red-300 bg-red-50' : 'border-line bg-white'}`}>
          {s.time} <span className="opacity-80">{s.booked}/{s.capacity}</span>
        </button>
      ))}
    </div>
  );
}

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
    const r = await status.run(() => post<Detail>(`/appointments/${id}/status`, { status: fd.get('status'), note: fd.get('note') || undefined, force: fd.get('force') === 'on' }), 'Status saved. The customer sees it when tracking.');
    if (r) { setData(r); f.reset(); setNewStatus(''); }
  };
  const addNote = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    const r = await note.run(() => post<Detail>(`/appointments/${id}/notes`, { note: new FormData(f).get('note') }), 'Note added');
    if (r) { setData(r); f.reset(); }
  };
  const saveJob = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), n = (k: string) => (fd.get(k) === '' ? null : Number(fd.get(k)));
    const r = await job.run(() => put<Detail>(`/appointments/${id}/job`, { estimatedCost: n('estimatedCost'), finalCharge: n('finalCharge') }));
    if (r) setData(r);
  };
  const reschedule = async () => {
    const r = await move.run(() => post<Detail>(`/appointments/${id}/reschedule`, moveTo), 'Moved. The customer sees the new time when tracking.');
    if (r) { setData(r); setMoveTo({ date: '', time: '', force: false }); }
  };
  const wa = `https://wa.me/91${a.phone}?text=${encodeURIComponent(`Hello ${a.name}, this is Computer World about your booking ${a.reference}.`)}`;
  const finished = a.status === 'completed' || a.status === 'cancelled';

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link to="/admin/appointments" className="link text-[0.95rem]">← Appointments</Link><h1 className="mt-1 text-3xl">{a.reference} <Badge status={a.status} /></h1></div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a className={btnLine} href={`tel:+91${a.phone}`}><Phone size={18} />Call</a>
          <a className={btnLine} href={wa} target="_blank" rel="noreferrer"><MessageCircle size={18} />WhatsApp</a>
          <button className={btnLine} onClick={() => print()}><Printer size={18} />Print job card</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Booking">
          <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5">
            <dt className="text-muted">When</dt><dd>{day(a.date)}, {a.time}</dd>
            <dt className="text-muted">Centre</dt><dd>{centreName(a.centre)}</dd>
            <dt className="text-muted">Service</dt><dd>{a.serviceName}</dd>
            <dt className="text-muted">Customer</dt><dd>{a.name}<br />{a.phone}{a.email && <><br />{a.email}</>}<br /><span className="text-muted">{a.customerVisits} booking(s) in total</span></dd>
            <dt className="text-muted">Device</dt><dd>{a.deviceType} · {a.brand} {a.model ?? ''}{a.serialNumber && <><br />Serial {a.serialNumber}</>}</dd>
            <dt className="text-muted">Warranty</dt><dd>{a.warranty === 'yes' ? 'Customer says yes (not verified)' : a.warranty === 'no' ? 'No' : 'Not sure'}</dd>
            <dt className="text-muted">Problem</dt><dd className="whitespace-pre-wrap">{a.problem}</dd>
            {a.customerNotes && <><dt className="text-muted">Customer notes</dt><dd className="whitespace-pre-wrap">{a.customerNotes}</dd></>}
            <dt className="text-muted">Source</dt><dd>{a.source === 'web' ? 'Website' : a.source === 'walkin' ? 'Walk-in' : 'Phone'} · {when(a.createdAt)}</dd>
          </dl>
        </Card>

        <div className="grid content-start gap-4 print:hidden">
          <Card title="Change status or send an update">
            <form onSubmit={saveStatus} className="grid gap-3">
              <L label="Status"><select name="status" className={inp} defaultValue={a.status} onChange={(e) => setNewStatus(e.target.value)}>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></L>
              <L label="Message for the customer (shown on the tracking page)"><textarea name="note" maxLength={500} rows={2} className={inp} /></L>
              {a.status === 'cancelled' && newStatus && newStatus !== 'cancelled' && <label className="flex items-center gap-2"><input type="checkbox" name="force" /> Allow even if the slot is now full</label>}
              <Msg msg={status.msg} />
              <button className={btnPrimary} disabled={status.busy}>Save</button>
            </form>
          </Card>
          <Card title="Charges">
            <form onSubmit={saveJob} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <L label="Estimate (₹, customer sees it)"><input name="estimatedCost" type="number" min="0" step="1" defaultValue={a.estimatedCost ?? ''} className={inp} /></L>
              <L label="Final charge (₹, staff only)"><input name="finalCharge" type="number" min="0" step="1" defaultValue={a.finalCharge ?? ''} className={inp} /></L>
              <button className={btnLine} disabled={job.busy}>Save</button>
            </form>
            <div className="mt-2"><Msg msg={job.msg} /></div>
          </Card>
        </div>
      </div>

      {!finished && (
        <Card title="Reschedule" className="print:hidden">
          <div className="grid gap-3">
            <L label="New date" className="max-w-56"><input type="date" className={inp} value={moveTo.date} min={todayIST()} onChange={(e) => setMoveTo({ ...moveTo, date: e.target.value, time: '' })} /></L>
            <SlotPicker centre={a.centre} date={moveTo.date} value={moveTo.time} onChange={(time) => setMoveTo({ ...moveTo, time })} />
            {moveTo.time && <label className="flex items-center gap-2"><input type="checkbox" checked={moveTo.force} onChange={(e) => setMoveTo({ ...moveTo, force: e.target.checked })} /> Allow overbooking this slot</label>}
            <Msg msg={move.msg} />
            <button className={`${btnPrimary} w-fit`} disabled={!moveTo.time || move.busy} onClick={reschedule}>Move appointment</button>
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Updates the customer sees">
          <ol className="grid gap-2">
            {a.history.map((h, i) => <li key={i} className="border-l-2 border-line pl-3"><Badge status={h.status} /> <span className="text-muted">{when(h.at)}{h.by && ` · ${h.by}`}</span>{h.note && <p className="mt-1">{h.note}</p>}</li>)}
          </ol>
        </Card>
        <Card title="Internal notes (never shown to customers)" className="print:hidden">
          <ol className="mb-3 grid gap-2">
            {a.internalNotes.length === 0 && <li className="text-muted">No notes yet.</li>}
            {a.internalNotes.map((n) => <li key={n.id} className="rounded-lg bg-mist p-3"><p className="whitespace-pre-wrap">{n.note}</p><p className="mt-1 text-sm text-muted">{when(n.at)}{n.by && ` · ${n.by}`}</p></li>)}
          </ol>
          <form onSubmit={addNote} className="grid gap-2">
            <L label="Add a note"><textarea name="note" required maxLength={2000} rows={2} className={inp} /></L>
            <Msg msg={note.msg} />
            <button className={`${btnLine} w-fit`} disabled={note.busy}>Add note</button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export function NewAppointment() {
  const navigate = useNavigate();
  const save = useAction();
  const [centre, setCentre] = useState<CentreId>('computer-world');
  const [device, setDevice] = useState('');
  const [when2, setWhen] = useState({ date: '', time: '', force: false });
  const [source, setSource] = useState<'walkin' | 'phone'>('walkin');
  const services = serviceList.filter((s) => s.centres.includes(centre) && (!device || (s.devices as string[]).includes(device)));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = {
      centre, source, deviceType: fd.deviceType, brand: fd.brand, model: fd.model, serialNumber: fd.serialNumber, service: fd.service,
      problem: fd.problem, warranty: fd.warranty, name: fd.name, phone: fd.phone, email: fd.email, notes: fd.notes,
      ...(source === 'phone' || when2.date ? { date: when2.date, time: when2.time, force: when2.force } : {}),
    };
    const r = await save.run(() => post<Detail>('/appointments', body), 'Booked');
    if (r) navigate(`/admin/appointments/${r.id}`);
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <h1 className="text-3xl">New booking</h1>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <L label="Type"><select className={inp} value={source} onChange={(e) => setSource(e.target.value as 'walkin' | 'phone')}><option value="walkin">Walk-in (device received now)</option><option value="phone">Phone booking</option></select></L>
          <L label="Centre"><select className={inp} value={centre} onChange={(e) => { setCentre(e.target.value as CentreId); setWhen({ date: '', time: '', force: false }); }}>{centreIds.map((c) => <option key={c} value={c}>{centreName(c)}</option>)}</select></L>
        </div>
      </Card>
      <Card title="Customer">
        <div className="grid gap-3 sm:grid-cols-3">
          <L label="Name"><input name="name" required minLength={2} maxLength={100} className={inp} /></L>
          <L label="Mobile (10 digits)"><input name="phone" required inputMode="tel" pattern="(\+91|0)?[6-9][0-9]{9}" className={inp} /></L>
          <L label="Email (optional)"><input name="email" type="email" className={inp} /></L>
        </div>
      </Card>
      <Card title="Device">
        <div className="grid gap-3 sm:grid-cols-3">
          <L label="Device"><select name="deviceType" required className={inp} value={device} onChange={(e) => setDevice(e.target.value)}><option value="">Choose</option>{deviceList.map((d) => <option key={d} value={d}>{d}</option>)}</select></L>
          <L label="Service"><select name="service" required className={inp}><option value="">Choose</option>{services.map((s) => <option key={s.slug} value={s.slug}>{s.name.en}</option>)}</select></L>
          <L label="Warranty"><select name="warranty" className={inp}><option value="unknown">Not sure</option><option value="yes">Customer says yes</option><option value="no">No</option></select></L>
          <L label="Brand"><input name="brand" required maxLength={60} defaultValue={centre === 'epson' ? 'Epson' : centre === 'hp' ? 'HP' : ''} key={centre} className={inp} /></L>
          <L label="Model"><input name="model" maxLength={80} className={inp} /></L>
          <L label="Serial number"><input name="serialNumber" maxLength={80} className={inp} /></L>
          <L label="Problem" className="sm:col-span-3"><textarea name="problem" required minLength={2} maxLength={1000} rows={3} className={inp} /></L>
          <L label="Notes" className="sm:col-span-3"><textarea name="notes" maxLength={500} rows={2} className={inp} /></L>
        </div>
      </Card>
      <Card title={source === 'walkin' ? 'Time (leave empty for now)' : 'Appointment time'}>
        <div className="grid gap-3">
          <L label="Date" className="max-w-56"><input type="date" className={inp} value={when2.date} required={source === 'phone'} onChange={(e) => setWhen({ ...when2, date: e.target.value, time: '' })} /></L>
          <SlotPicker centre={centre} date={when2.date} value={when2.time} onChange={(time) => setWhen({ ...when2, time })} />
          {when2.time && <label className="flex items-center gap-2"><input type="checkbox" checked={when2.force} onChange={(e) => setWhen({ ...when2, force: e.target.checked })} /> Allow overbooking this slot</label>}
        </div>
      </Card>
      <Msg msg={save.msg} />
      <button className={`${btnPrimary} w-fit`} disabled={save.busy || (Boolean(when2.date) && !when2.time)}>{save.busy ? 'Saving…' : 'Create booking'}</button>
    </form>
  );
}
