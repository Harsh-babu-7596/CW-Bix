import { useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { post, req, setCsrf, whenSignedOut, type Session } from './api';
import { AppointmentDetail } from './appointments/AppointmentDetail';
import { AppointmentList } from './appointments/AppointmentList';
import { NewAppointment } from './appointments/NewAppointment';
import { Dashboard } from './dashboard/Dashboard';
import { Health } from './health/Health';
import { Centres } from './manage/Centres';
import { Enquiries } from './manage/Enquiries';
import { Orders } from './manage/Orders';
import { Products } from './manage/Products';
import { Services } from './manage/Services';
import { Settings } from './manage/Settings';
import { AdminShell } from './shell/AdminShell';
import { Login } from './shell/Login';
import { useAdminHead } from './shell/useAdminHead';
import { Loading } from './ui/Loading';
import './admin.css';

/**
 * Staff area at /admin. Checks the session first: signed out shows the login form,
 * signed in shows the menu and the screen for the current address.
 */
export default function AdminApp() {
  useAdminHead();
  // undefined = still checking, null = signed out
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    whenSignedOut(() => setSession(null)); // any 401 from the API returns to the login form
    req<Session>('GET', '/session').then((s) => { setCsrf(s.csrfToken); setSession(s); }, () => setSession(null));
  }, []);

  if (session === undefined) return <main className="admin-checking"><Loading /></main>;
  if (!session) return <Login onDone={(s) => { setCsrf(s.csrfToken); setSession(s); }} />;

  const signOut = async () => { await post('/logout').catch(() => {}); setSession(null); navigate('/admin'); };
  return (
    <AdminShell username={session.username} onSignOut={signOut}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="appointments" element={<AppointmentList />} />
        <Route path="appointments/:id" element={<AppointmentDetail />} />
        <Route path="new" element={<NewAppointment />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="orders" element={<Orders />} />
        <Route path="products" element={<Products />} />
        <Route path="services" element={<Services />} />
        <Route path="centres" element={<Centres />} />
        <Route path="health" element={<Health />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<p>Page not found. <Link className="link" to="/admin">Dashboard</Link></p>} />
      </Routes>
    </AdminShell>
  );
}
