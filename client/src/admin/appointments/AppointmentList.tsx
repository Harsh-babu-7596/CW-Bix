import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { centreIds } from '../../config/business';
import { get, type Page, type Row } from '../api';
import { centreName, day, STATUS_LABELS } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import './AppointmentList.css';

/** Filters live in the address bar, so a filtered list can be bookmarked or shared with a colleague. */
const FILTERS = ['q', 'status', 'centre', 'from', 'to', 'page'] as const;

export function AppointmentList() {
  const [params, setParams] = useSearchParams();
  const qs = new URLSearchParams(FILTERS.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : []))).toString();
  const { data, error } = useLoad(() => get<Page<Row>>(`/appointments?${qs}`), [qs]);
  const page = Number(params.get('page') || 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  /** Changes one filter; any change other than the page number goes back to page 1. */
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k !== 'page') p.delete('page');
    setParams(p);
  };

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1 className="admin-page__title">Appointments</h1>
        <div className="admin-buttons admin-buttons--nowrap">
          <a className="admin-btn admin-btn--line" href={`/api/admin/appointments.csv?${qs}`} download><Download size={18} />CSV</a>
          <Link className="admin-btn admin-btn--primary" to="/admin/new">New booking</Link>
        </div>
      </div>
      <Card>
        <form className="appointment-filters" onSubmit={(e) => { e.preventDefault(); set('q', String(new FormData(e.currentTarget).get('q') ?? '').trim()); }}>
          <LabeledField label="Search" className="appointment-filters__search">
            <input name="q" defaultValue={params.get('q') ?? ''} placeholder="Reference, name, mobile, model" className="admin-input" type="search" />
          </LabeledField>
          <LabeledField label="Status">
            <select className="admin-input" value={params.get('status') ?? ''} onChange={(e) => set('status', e.target.value)}>
              <option value="">All</option><option value="open">Not finished</option><option value="active">In workshop</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </LabeledField>
          <LabeledField label="Centre">
            <select className="admin-input" value={params.get('centre') ?? ''} onChange={(e) => set('centre', e.target.value)}>
              <option value="">All</option>{centreIds.map((c) => <option key={c} value={c}>{centreName(c)}</option>)}
            </select>
          </LabeledField>
          <div className="appointment-filters__dates">
            <LabeledField label="From"><input type="date" className="admin-input" value={params.get('from') ?? ''} onChange={(e) => set('from', e.target.value)} /></LabeledField>
            <LabeledField label="To"><input type="date" className="admin-input" value={params.get('to') ?? ''} onChange={(e) => set('to', e.target.value)} /></LabeledField>
          </div>
        </form>
      </Card>
      {!data ? <Loading error={error} /> : (
        <Card title={`${data.total} found`}>
          {data.items.length === 0 ? <p className="admin-muted">No appointments match.</p> : (
            <ul className="admin-list">
              {data.items.map((a) => (
                <li key={a.id}>
                  <Link to={`/admin/appointments/${a.id}`} className="appointment-row">
                    <span>
                      <span className="appointment-row__strong">{day(a.date)}</span>
                      <span className="admin-muted">{a.time} · {a.reference}</span>
                    </span>
                    <span>
                      <span className="appointment-row__strong">{a.name} <span className="appointment-row__phone">{a.phone}</span></span>
                      <span className="admin-muted">{a.brand} {a.model ?? ''} · {a.serviceName} · {centreName(a.centre)}</span>
                    </span>
                    <Badge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <div className="pager">
              <button className="admin-btn admin-btn--line" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button className="admin-btn admin-btn--line" disabled={page >= pages} onClick={() => set('page', String(page + 1))}>Next</button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
