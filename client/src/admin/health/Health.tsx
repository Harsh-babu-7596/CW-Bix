import { useEffect } from 'react';
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import { get } from '../api';
import { when } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { Loading } from '../ui/Loading';
import { Bars } from './Bars';
import './Health.css';

type Level = 'ok' | 'warn' | 'bad';
interface HealthData {
  now: string;
  checks: { name: string; level: Level; text: string }[];
  live: {
    startedAt: string; activeNow: number; day: { visitors: number; views: number; errors: number; limited: number };
    api: { perMinute: number; typicalMs: number | null; slowMs: number | null }; loopDelayMs: number;
    perHour: { hour: string; visitors: number }[]; problems: { at: string; what: string; status: number }[];
  };
  totals: { customers: number; newCustomers: number; bookings: number; orders: number; enquiries: number; staffSessions: number };
  days: { day: string; bookings: number; orders: number }[];
  server: { node: string; memoryMb: number; databaseMb: number; release: string | null };
}

const ICONS = { ok: CircleCheck, warn: TriangleAlert, bad: CircleAlert };
const WORDS: Record<Level, string> = { ok: 'Good', warn: 'Check soon', bad: 'Needs attention' };
const REFRESH_MS = 15_000;
const hour = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', timeZone: 'Asia/Kolkata' });
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Is the website well, and how many people use it? Refreshes by itself while the page is open. */
export function Health() {
  const { data, error, reload } = useLoad(() => get<HealthData>('/health'), []);
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) reload(); }, REFRESH_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!data) return <Loading error={error} />;
  const { live, totals, server } = data;
  const worst: Level = data.checks.some((c) => c.level === 'bad') ? 'bad' : data.checks.some((c) => c.level === 'warn') ? 'warn' : 'ok';
  const Worst = ICONS[worst];
  const people: [string, number, string][] = [
    ['On the website now', live.activeNow, 'active in the last 5 minutes'],
    ['Visitors, last 24 hours', live.day.visitors, `${live.day.views} pages opened`],
    ['Customers', totals.customers, `${totals.newCustomers} new in the last 7 days`],
    ['Bookings and orders', totals.bookings + totals.orders, `${totals.bookings} bookings, ${totals.orders} orders`],
  ];

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1 className="admin-page__title">Health</h1>
        <p className="admin-muted">Updated {when(data.now)}{error && <span className="admin-error"> · {error}</span>}</p>
      </div>
      <p className={`health-summary health-summary--${worst}`}>
        <Worst size={24} aria-hidden />
        {worst === 'ok' ? 'Everything is working well.' : worst === 'warn' ? 'The website works, but something needs a look soon.' : 'Something needs your attention now.'}
      </p>

      <ul className="health-tiles">
        {people.map(([label, value, note]) => (
          <li key={label} className="health-tile"><p className="health-tile__label">{label}</p><p className="health-tile__value">{value.toLocaleString('en-IN')}</p><p className="health-tile__note">{note}</p></li>
        ))}
      </ul>

      <Card title="Checks">
        <ul className="admin-list">
          {data.checks.map((c) => {
            const Icon = ICONS[c.level];
            return (
              <li key={c.name} className="health-check">
                <span className={`health-check__state health-check__state--${c.level}`}><Icon size={20} aria-hidden />{WORDS[c.level]}</span>
                <span className="health-check__name">{c.name}</span>
                <span className="admin-muted">{c.text}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card><Bars title="Visitors per hour, last 24 hours" unit="visitors" every={6} bars={live.perHour.map((h) => ({ label: hour(h.hour), value: h.visitors }))} /></Card>
      <div className="health-pair">
        <Card><Bars title="Bookings per day, last 14 days" unit="bookings" every={4} bars={data.days.map((d) => ({ label: shortDay(d.day), value: d.bookings }))} /></Card>
        <Card><Bars title="Online orders per day, last 14 days" unit="orders" every={4} bars={data.days.map((d) => ({ label: shortDay(d.day), value: d.orders }))} /></Card>
      </div>

      <div className="health-pair">
        <Card title="Server">
          <dl className="health-facts">
            <dt>Running since</dt><dd>{when(live.startedAt)}</dd>
            <dt>Requests per minute</dt><dd>{live.api.perMinute}</dd>
            <dt>Typical answer time</dt><dd>{live.api.typicalMs === null ? '—' : `${live.api.typicalMs} ms`}</dd>
            <dt>Longest wait for the processor</dt><dd>{live.loopDelayMs} ms</dd>
            <dt>Turned away for too many tries</dt><dd>{live.day.limited} in 24 hours</dd>
            <dt>Website memory</dt><dd>{server.memoryMb} MB</dd>
            <dt>Database size</dt><dd>{server.databaseMb} MB</dd>
            <dt>Staff signed in</dt><dd>{totals.staffSessions}</dd>
          </dl>
        </Card>
        <Card title="Latest server errors">
          {live.problems.length === 0 ? <p className="admin-muted">None since the server started.</p> : (
            <ul className="admin-list">{live.problems.map((p, i) => <li key={i} className="health-problem"><span>{when(p.at)}</span><span>{p.status}</span><code>{p.what}</code></li>)}</ul>
          )}
        </Card>
      </div>
      <p className="admin-muted">Visitor numbers are counted without storing who people are, and start again when the server restarts. Search engines and other robots are left out.</p>
    </div>
  );
}
