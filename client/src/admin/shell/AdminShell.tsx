import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Activity, CalendarCheck, ClipboardList, LayoutDashboard, LogOut, MessageSquare, Package, Plus, Settings, ShoppingCart, Store, Wrench } from 'lucide-react';
import { ThemeToggle } from '../../components/layout/ThemeToggle';
import './AdminShell.css';

/** Admin menu. Add a screen here and a <Route> in AdminApp.tsx. */
const nav = [
  ['/admin', 'Dashboard', LayoutDashboard],
  ['/admin/appointments', 'Appointments', CalendarCheck],
  ['/admin/new', 'New booking', Plus],
  ['/admin/orders', 'Orders', ShoppingCart],
  ['/admin/enquiries', 'Enquiries', MessageSquare],
  ['/admin/products', 'Products', Package],
  ['/admin/services', 'Services', Wrench],
  ['/admin/centres', 'Centres & hours', Store],
  ['/admin/health', 'Health', Activity],
  ['/admin/settings', 'Settings', Settings],
] as const;

/** Menu on the left on desktop, a scrolling bar at the top on phones; the screen on the right. */
export function AdminShell({ username, onSignOut, children }: { username: string; onSignOut: () => void; children: ReactNode }) {
  return (
    <div className="admin-shell">
      <header className="admin-shell__sidebar">
        <div className="admin-shell__top">
          <Link to="/admin" className="admin-shell__brand"><ClipboardList size={20} /> Computer World</Link>
          <div className="admin-shell__tools">
            <ThemeToggle className="theme-toggle--on-dark" />
            <button onClick={onSignOut} className="admin-shell__sign-out"><LogOut size={18} />Sign out</button>
          </div>
        </div>
        <nav aria-label="Admin" className="admin-shell__nav">
          {nav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `admin-shell__link${isActive ? ' is-active' : ''}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
        <p className="admin-shell__user">Signed in as {username}</p>
      </header>
      <main className="admin-shell__main">{children}</main>
    </div>
  );
}
