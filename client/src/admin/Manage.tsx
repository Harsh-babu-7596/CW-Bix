import { useState, type FormEvent } from 'react';
import { del, get, patch, post, put, type Page } from './api';
import { btnDanger, btnLine, btnPrimary, Card, day, inp, L, Loading, money, Msg, useAction, useLoad, when } from './ui';

// ---------------- Enquiries ----------------
interface Enquiry { id: number; name: string; phone: string; email: string | null; topic: string; product: string | null; message: string; status: string; createdAt: string }

export function Enquiries() {
  const [status, setStatus] = useState('new');
  const { data, error, reload } = useLoad(() => get<Page<Enquiry>>(`/enquiries?${status ? `status=${status}` : ''}`), [status]);
  const act = useAction();
  const setTo = async (id: number, s: string) => { if (await act.run(() => patch(`/enquiries/${id}`, { status: s }))) reload(); };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl">Enquiries</h1>
        <L label="Show"><select className={inp} value={status} onChange={(e) => setStatus(e.target.value)}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option><option value="">All</option></select></L>
      </div>
      <Msg msg={act.msg} />
      {!data ? <Loading error={error} /> : data.items.length === 0 ? <Card><p className="text-muted">No enquiries here.</p></Card> : data.items.map((e) => (
        <Card key={e.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{e.name} · <a className="link" href={`tel:+91${e.phone}`}>{e.phone}</a>{e.email && <> · {e.email}</>}</p>
              <p className="text-sm text-muted">{when(e.createdAt)} · {e.topic}{e.product && ` · ${e.product}`} · {e.status}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a className={btnLine} target="_blank" rel="noreferrer" href={`https://wa.me/91${e.phone}?text=${encodeURIComponent(`Hello ${e.name}, this is Computer World replying to your enquiry.`)}`}>WhatsApp</a>
              {e.status !== 'contacted' && <button className={btnLine} disabled={act.busy} onClick={() => setTo(e.id, 'contacted')}>Mark contacted</button>}
              {e.status !== 'closed' && <button className={btnLine} disabled={act.busy} onClick={() => setTo(e.id, 'closed')}>Close</button>}
            </div>
          </div>
          <p className="mt-2 whitespace-pre-wrap">{e.message}</p>
        </Card>
      ))}
    </div>
  );
}

// ---------------- Products ----------------
interface Category { id: number; slug: string; name_en: string }
interface Product { id: number; category: string; name: string; brand: string | null; description_en: string | null; description_hi: string | null; image_url: string | null; price: number | null; enabled: boolean; sort_order: number }

function ProductForm({ p, categories, onSaved, onCancel }: { p?: Product; categories: Category[]; onSaved: () => void; onCancel?: () => void }) {
  const act = useAction();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = { category: f.category, name: f.name, brand: f.brand, description_en: f.description_en, description_hi: f.description_hi, image_url: f.image_url, price: f.price === '' ? null : Number(f.price), enabled: f.enabled === 'on', sort_order: Number(f.sort_order || 0) };
    if (await act.run(() => (p ? patch(`/products/${p.id}`, body) : post('/products', body)))) onSaved();
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <L label="Category"><select name="category" className={inp} defaultValue={p?.category ?? 'printers'}>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name_en}</option>)}</select></L>
      <L label="Name"><input name="name" required minLength={2} maxLength={120} defaultValue={p?.name} className={inp} /></L>
      <L label="Brand"><input name="brand" maxLength={60} defaultValue={p?.brand ?? ''} className={inp} /></L>
      <L label="Description (English)" className="sm:col-span-3"><input name="description_en" maxLength={500} defaultValue={p?.description_en ?? ''} className={inp} /></L>
      <L label="Description (Hindi)" className="sm:col-span-3"><input name="description_hi" maxLength={500} defaultValue={p?.description_hi ?? ''} className={inp} lang="hi" /></L>
      <L label="Image path (on this site, e.g. /images/products/l1250.webp)"><input name="image_url" maxLength={300} pattern="/[A-Za-z0-9/_.\-]+" defaultValue={p?.image_url ?? ''} className={inp} /></L>
      <L label="Price ₹ (leave empty for “ask for price”)"><input name="price" type="number" min="0" step="1" defaultValue={p?.price ?? ''} className={inp} /></L>
      <L label="Order"><input name="sort_order" type="number" defaultValue={p?.sort_order ?? 0} className={inp} /></L>
      <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={p?.enabled ?? true} /> Show on the website</label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <button className={btnPrimary} disabled={act.busy}>{p ? 'Save' : 'Add product'}</button>
        {onCancel && <button type="button" className={btnLine} onClick={onCancel}>Cancel</button>}
        <Msg msg={act.msg} />
      </div>
    </form>
  );
}

export function Products() {
  const { data, error, reload } = useLoad(() => get<{ categories: Category[]; products: Product[] }>('/products'), []);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const remove = async (p: Product) => { if (confirm(`Delete ${p.name}? This cannot be undone. Untick "Show on the website" instead to hide it.`) && await act.run(() => del(`/products/${p.id}`), 'Deleted')) reload(); };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Products</h1><button className={btnPrimary} onClick={() => setEditing('new')}>Add product</button></div>
      <p className="text-muted">Enter prices only when they are current. Empty price shows “Ask on WhatsApp”. Epson printers show on the Epson page.</p>
      <Msg msg={act.msg} />
      {editing === 'new' && <Card title="New product"><ProductForm categories={data.categories} onSaved={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} /></Card>}
      <Card>
        <ul className="divide-y divide-line">
          {data.products.map((p) => (
            <li key={p.id} className="py-3">
              {editing === p.id ? <ProductForm p={p} categories={data.categories} onSaved={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} /> : (
                <div className="flex flex-wrap items-center gap-3">
                  {p.image_url ? <img src={p.image_url} alt="" width="56" height="56" className="size-14 rounded-lg bg-mist object-contain" /> : <span className="size-14 rounded-lg bg-mist" />}
                  <span className="min-w-48 flex-1"><span className="block font-semibold">{p.name}{!p.enabled && <span className="ml-2 text-sm font-normal text-danger">hidden</span>}</span><span className="text-muted">{p.category} · {money(p.price)}</span></span>
                  <button className={btnLine} onClick={() => setEditing(p.id)}>Edit</button>
                  <button className={btnDanger} onClick={() => remove(p)}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

// ---------------- Services ----------------
interface Service { id: number; slug: string; name_en: string; name_hi: string; featured: boolean; enabled: boolean; centres: string[] }

export function Services() {
  const { data, error, reload } = useLoad(() => get<Service[]>('/services'), []);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const toggle = async (s: Service) => { if (await act.run(() => patch(`/services/${s.id}`, { enabled: !s.enabled }), s.enabled ? `${s.name_en} switched off` : `${s.name_en} switched on`)) reload(); };
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl">Services</h1>
      <p className="text-muted">A service that is switched off cannot be booked online. Existing bookings are kept.</p>
      <Msg msg={act.msg} />
      <Card>
        <ul className="divide-y divide-line">
          {data.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-48 flex-1"><span className="block font-semibold">{s.name_en}</span><span className="text-muted" lang="hi">{s.name_hi}</span><span className="block text-sm text-muted">{s.centres.join(', ')}</span></span>
              <button className={s.enabled ? btnLine : btnPrimary} disabled={act.busy} onClick={() => toggle(s)} aria-pressed={s.enabled}>{s.enabled ? 'On — switch off' : 'Off — switch on'}</button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

// ---------------- Centres, hours, holidays ----------------
interface Hours { weekday: number; closed: boolean; opens: string | null; closes: string | null }
interface Centre {
  id: number; slug: string; name_en: string; name_hi: string; address_en: string | null; address_hi: string | null; phone: string | null; maps_url: string | null;
  authorization_note: string | null; hours_confirmed: boolean; enabled: boolean; slot_minutes: number; slot_capacity: number; hours: Hours[];
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function CentreCard({ c, onSaved }: { c: Centre; onSaved: () => void }) {
  const info = useAction(), hrs = useAction();
  const [hours, setHours] = useState<Hours[]>(() => DAYS.map((_, i) => c.hours.find((h) => h.weekday === i) ?? { weekday: i, closed: true, opens: null, closes: null }));
  const saveInfo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = { name_en: f.name_en, name_hi: f.name_hi, address_en: f.address_en, address_hi: f.address_hi, phone: f.phone, maps_url: f.maps_url, authorization_note: f.authorization_note,
      slot_minutes: Number(f.slot_minutes), slot_capacity: Number(f.slot_capacity), hours_confirmed: f.hours_confirmed === 'on', enabled: f.enabled === 'on' };
    if (await info.run(() => patch(`/centres/${c.id}`, body))) onSaved();
  };
  const setDay = (i: number, h: Partial<Hours>) => setHours(hours.map((x, j) => (j === i ? { ...x, ...h } : x)));
  return (
    <Card title={c.name_en}>
      <form onSubmit={saveInfo} className="grid gap-3 sm:grid-cols-2">
        <L label="Name (English)"><input name="name_en" required defaultValue={c.name_en} className={inp} /></L>
        <L label="Name (Hindi)"><input name="name_hi" required defaultValue={c.name_hi} className={inp} lang="hi" /></L>
        <L label="Address (English)"><input name="address_en" defaultValue={c.address_en ?? ''} className={inp} /></L>
        <L label="Address (Hindi)"><input name="address_hi" defaultValue={c.address_hi ?? ''} className={inp} lang="hi" /></L>
        <L label="Phone"><input name="phone" defaultValue={c.phone ?? ''} className={inp} /></L>
        <L label="Google Maps link (https)"><input name="maps_url" type="url" defaultValue={c.maps_url ?? ''} className={inp} /></L>
        <L label="Authorisation wording (only what your agreement allows)" className="sm:col-span-2"><input name="authorization_note" maxLength={200} defaultValue={c.authorization_note ?? ''} className={inp} /></L>
        <L label="Minutes per slot"><select name="slot_minutes" defaultValue={c.slot_minutes} className={inp}>{[15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n}>{n}</option>)}</select></L>
        <L label="Bookings per slot"><input name="slot_capacity" type="number" min="1" max="50" defaultValue={c.slot_capacity} className={inp} /></L>
        <label className="flex items-center gap-2"><input type="checkbox" name="hours_confirmed" defaultChecked={c.hours_confirmed} /> Hours are confirmed (show them publicly)</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={c.enabled} /> Accept bookings</label>
        <div className="flex items-center gap-3 sm:col-span-2"><button className={btnPrimary} disabled={info.busy}>Save details</button><Msg msg={info.msg} /></div>
      </form>
      <h3 className="mt-6 mb-2 font-semibold">Opening hours (used for booking slots)</h3>
      <div className="grid gap-2">
        {hours.map((h, i) => (
          <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-2 last:border-0">
            <span className="w-24 font-medium">{DAYS[i]}</span>
            <label className="flex items-center gap-1 text-[0.95rem]"><input type="checkbox" checked={h.closed} onChange={(e) => setDay(i, { closed: e.target.checked, opens: e.target.checked ? null : h.opens ?? '10:30', closes: e.target.checked ? null : h.closes ?? '20:30' })} />Closed</label>
            <input type="time" aria-label={`${DAYS[i]} opens`} disabled={h.closed} value={h.opens ?? ''} onChange={(e) => setDay(i, { opens: e.target.value })} className={`${inp} w-34`} />
            <input type="time" aria-label={`${DAYS[i]} closes`} disabled={h.closed} value={h.closes ?? ''} onChange={(e) => setDay(i, { closes: e.target.value })} className={`${inp} w-34`} />
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3"><button className={btnLine} disabled={hrs.busy} onClick={async () => { if (await hrs.run(() => put(`/centres/${c.id}/hours`, hours))) onSaved(); }}>Save hours</button><Msg msg={hrs.msg} /></div>
    </Card>
  );
}

interface Blocked { id: number; date: string; reason: string | null; centre: string | null }

export function Centres() {
  const { data, error, reload } = useLoad(() => Promise.all([get<Centre[]>('/centres'), get<Blocked[]>('/blocked-dates')]), []);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const [centres, blocked] = data;
  const addHoliday = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, fd = Object.fromEntries(new FormData(f)) as Record<string, string>;
    const r = await act.run(() => post<{ existingBookings: number }>('/blocked-dates', { date: fd.date, centre: fd.centre || null, reason: fd.reason }), 'Holiday added');
    if (r) {
      if (r.existingBookings) alert(`${r.existingBookings} booking(s) already exist on that day. Open Appointments to move or cancel them.`);
      f.reset(); reload();
    }
  };
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl">Centres & hours</h1>
      <Card title="Holidays and closed days">
        <form onSubmit={addHoliday} className="grid gap-3 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end">
          <L label="Date"><input name="date" type="date" required className={inp} /></L>
          <L label="Centre"><select name="centre" className={inp}><option value="">All centres</option>{centres.map((c) => <option key={c.id} value={c.slug}>{c.name_en}</option>)}</select></L>
          <L label="Reason (optional)"><input name="reason" maxLength={150} className={inp} /></L>
          <button className={btnPrimary} disabled={act.busy}>Add</button>
        </form>
        <div className="mt-2"><Msg msg={act.msg} /></div>
        <ul className="mt-3 divide-y divide-line">
          {blocked.length === 0 && <li className="text-muted">No upcoming holidays.</li>}
          {blocked.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2">
              <span>{day(b.date)} · {b.centre ?? 'All centres'}{b.reason && ` · ${b.reason}`}</span>
              <button className={btnLine} onClick={async () => { if (await act.run(() => del(`/blocked-dates/${b.id}`), 'Removed')) reload(); }}>Remove</button>
            </li>
          ))}
        </ul>
      </Card>
      {centres.map((c) => <CentreCard key={c.id} c={c} onSaved={reload} />)}
    </div>
  );
}

// ---------------- Settings ----------------
type Settings = Record<string, string>;

export function SettingsPage() {
  const { data, error, reload } = useLoad(() => get<Settings>('/settings'), []);
  const s = useAction(), pw = useAction();
  if (!data) return <Loading error={error} />;
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (await s.run(() => patch('/settings', { ...f, auto_confirm: f.auto_confirm === 'on' }))) reload();
  };
  const changePw = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, fd = new FormData(f);
    if (fd.get('next') !== fd.get('again')) return pw.run(() => Promise.reject(new Error('The new passwords do not match')));
    if (await pw.run(() => post('/password', { current: fd.get('current'), next: fd.get('next') }), 'Password changed. Other devices were signed out.')) f.reset();
  };
  const field = (k: string, label: string, type = 'text') => <L label={label}><input name={k} type={type} defaultValue={data[k]} className={inp} /></L>;
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl">Settings</h1>
      <Card title="Business and booking">
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          {field('business_name', 'Business name')}
          {field('phone', 'Phone (with +91)')}
          {field('whatsapp', 'WhatsApp number (digits, with 91)')}
          {field('email', 'Email', 'email')}
          {field('facebook_url', 'Facebook page (https)', 'url')}
          {field('instagram_url', 'Instagram (https)', 'url')}
          {field('youtube_url', 'YouTube (https)', 'url')}
          {field('booking_window_days', 'Days ahead customers can book', 'number')}
          {field('min_notice_minutes', 'Minimum notice for online booking (minutes)', 'number')}
          <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" name="auto_confirm" defaultChecked={data.auto_confirm === '1'} /> Confirm online bookings automatically (otherwise they wait for you as “Requested”)</label>
          <div className="flex items-center gap-3 sm:col-span-2"><button className={btnPrimary} disabled={s.busy}>Save</button><Msg msg={s.msg} /></div>
        </form>
        <p className="mt-3 text-[0.95rem] text-muted">The phone, address and hours printed on the public pages come from the website build (client/src/config/business.ts). Change them there too and rebuild, so search engines see the same details.</p>
      </Card>
      <Card title="Change your password">
        <form onSubmit={changePw} className="grid gap-3 sm:grid-cols-3">
          <L label="Current password"><input name="current" type="password" required autoComplete="current-password" className={inp} /></L>
          <L label="New password (10+ characters)"><input name="next" type="password" required minLength={10} autoComplete="new-password" className={inp} /></L>
          <L label="New password again"><input name="again" type="password" required minLength={10} autoComplete="new-password" className={inp} /></L>
          <div className="flex items-center gap-3 sm:col-span-3"><button className={btnPrimary} disabled={pw.busy}>Change password</button><Msg msg={pw.msg} /></div>
        </form>
      </Card>
    </div>
  );
}
