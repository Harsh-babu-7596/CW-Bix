import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { CalendarCheck, ClipboardList, LayoutDashboard, LogOut, MessageSquare, Package, Plus, Settings, Store, Wrench } from 'lucide-react';
import { AdminError, get, post, req, setCsrf, whenSignedOut, type Row } from './api';
import { Badge, btnPrimary, Card, centreName, day, inp, L, Loading, money, useLoad } from './ui';
import { AppointmentDetail, Appointments, NewAppointment } from './Appointments';
import { Centres, Enquiries, Products, Services, SettingsPage } from './Manage';

interface Session { username: string; csrfToken: string; expiresAt: string }

function useAdminHead() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Admin | Computer World';
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.append(meta);
    return () => { document.title = prev; meta.remove(); };
  }, []);
}

function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { onDone(await post<Session>('/login', { username: f.get('username'), password: f.get('password') })); }
    catch (err) { setError((err as AdminError).message); }
    finally { setBusy(false); }
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-mist p-4">
      <form onSubmit={submit} className="grid w-full max-w-sm gap-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl">Computer World admin</h1>
        <L label="Username"><input name="username" autoComplete="username" required className={inp} /></L>
        <L label="Password"><input name="password" type="password" autoComplete="current-password" required className={inp} /></L>
        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
        <button className={btnPrimary} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="link text-center text-[0.95rem]">Back to the website</Link>
      </form>
    </main>
  );
}

const nav = [
  ['/admin', 'Dashboard', LayoutDashboard], ['/admin/appointments', 'Appointments', CalendarCheck], ['/admin/new', 'New booking', Plus],
  ['/admin/enquiries', 'Enquiries', MessageSquare], ['/admin/products', 'Products', Package], ['/admin/services', 'Services', Wrench],
  ['/admin/centres', 'Centres & hours', Store], ['/admin/settings', 'Settings', Settings],
] as const;

interface Dash { today: string; kpis: Record<string, number>; upcoming: Row[] }

function Dashboard() {
  const { data, error } = useLoad(() => get<Dash>('/dashboard'), []);
  if (!data) return <Loading error={error} />;
  const k = data.kpis;
  const tiles: [string, string | number, string][] = [
    ['Today', k.today, `/admin/appointments?from=${data.today}&to=${data.today}`], ['To confirm', k.awaitingConfirmation, '/admin/appointments?status=requested'],
    ['In workshop', k.inWorkshop, '/admin/appointments?status=active'], ['Awaiting approval', k.awaitingApproval, '/admin/appointments?status=awaiting_approval'],
    ['Ready for pickup', k.ready, '/admin/appointments?status=ready'], ['New enquiries', k.newEnquiries, '/admin/enquiries'],
    ['Completed this month', k.completedThisMonth, '/admin/appointments?status=completed'], ['Charged this month', money(k.chargedThisMonth), '/admin/appointments?status=completed'],
  ];
  return (
    <div className="grid gap-5">
      <h1 className="text-3xl">Dashboard</h1>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value, to]) => (
          <li key={label}><Link to={to} className="block rounded-2xl border border-line bg-white p-4 hover:border-electric">
            <span className="block text-[0.95rem] text-muted">{label}</span><span className="mt-1 block text-3xl font-semibold">{value}</span>
          </Link></li>
        ))}
      </ul>
      <Card title="Coming up (requested and confirmed)">
        {data.upcoming.length === 0 ? <p className="text-muted">Nothing booked yet.</p> : (
          <ul className="divide-y divide-line">
            {data.upcoming.map((a) => (
              <li key={a.id}><Link to={`/admin/appointments/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-mist">
                <span className="w-44 font-semibold">{day(a.date)} {a.time}</span><span className="min-w-40 flex-1">{a.name} · {a.brand} {a.model ?? ''}</span>
                <span className="text-muted">{centreName(a.centre)}</span><Badge status={a.status} />
              </Link></li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function AdminApp() {
  useAdminHead();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    whenSignedOut(() => setSession(null));
    req<Session>('GET', '/session').then((s) => { setCsrf(s.csrfToken); setSession(s); }, () => setSession(null));
  }, []);

  if (session === undefined) return <main className="grid min-h-dvh place-items-center"><Loading /></main>;
  if (!session) return <Login onDone={(s) => { setCsrf(s.csrfToken); setSession(s); }} />;

  const logout = async () => { await post('/logout').catch(() => {}); setSession(null); navigate('/admin'); };
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-20 bg-navy text-white lg:h-dvh">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block">
          <Link to="/admin" className="flex items-center gap-2 font-semibold"><ClipboardList size={20} /> Computer World</Link>
          <button onClick={logout} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-white/85 hover:text-white lg:mt-2"><LogOut size={18} />Sign out</button>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:grid lg:px-3">
          {nav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-[0.95rem] ${isActive ? 'bg-white text-navy' : 'text-white/85 hover:bg-white/10'}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
        <p className="hidden px-4 pt-4 text-sm text-white/70 lg:block">Signed in as {session.username}</p>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-6xl p-4 sm:p-6">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="appointments" element={<Appointments />} />
          <Route path="appointments/:id" element={<AppointmentDetail />} />
          <Route path="new" element={<NewAppointment />} />
          <Route path="enquiries" element={<Enquiries />} />
          <Route path="products" element={<Products />} />
          <Route path="services" element={<Services />} />
          <Route path="centres" element={<Centres />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<p>Page not found. <Link className="link" to="/admin">Dashboard</Link></p>} />
        </Routes>
      </main>
    </div>
  );
}
