import { Link } from 'react-router-dom';
import { get, type Row } from '../api';
import { centreName, day, money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Loading } from '../ui/Loading';
import './Dashboard.css';

interface DashboardData { today: string; kpis: Record<string, number>; upcoming: Row[] }

/** Today's numbers as tiles (each opens the matching list) and the next bookings. */
export function Dashboard() {
  const { data, error } = useLoad(() => get<DashboardData>('/dashboard'), []);
  if (!data) return <Loading error={error} />;
  const k = data.kpis;
  const list = (query: string) => `/admin/appointments?${query}`;
  const tiles: [label: string, value: string | number, to: string][] = [
    ['Today', k.today, list(`from=${data.today}&to=${data.today}`)],
    ['To confirm', k.awaitingConfirmation, list('status=requested')],
    ['In workshop', k.inWorkshop, list('status=active')],
    ['Awaiting approval', k.awaitingApproval, list('status=awaiting_approval')],
    ['Ready for pickup', k.ready, list('status=ready')],
    ['New orders', k.newOrders, '/admin/orders'],
    ['New enquiries', k.newEnquiries, '/admin/enquiries'],
    ['Completed this month', k.completedThisMonth, list('status=completed')],
    ['Charged this month', money(k.chargedThisMonth), list('status=completed')],
  ];
  return (
    <div className="dashboard">
      <h1 className="admin-page__title">Dashboard</h1>
      <ul className="dashboard__tiles">
        {tiles.map(([label, value, to]) => (
          <li key={label}>
            <Link to={to} className="kpi">
              <span className="kpi__label">{label}</span>
              <span className="kpi__value">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Card title="Coming up (requested and confirmed)">
        {data.upcoming.length === 0 ? <p className="admin-muted">Nothing booked yet.</p> : (
          <ul className="admin-list">
            {data.upcoming.map((a) => (
              <li key={a.id}>
                <Link to={`/admin/appointments/${a.id}`} className="upcoming">
                  <span className="upcoming__when">{day(a.date)} {a.time}</span>
                  <span className="upcoming__who">{a.name} · {a.brand} {a.model ?? ''}</span>
                  <span className="admin-muted">{centreName(a.centre)}</span>
                  <Badge status={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
