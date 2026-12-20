import { useState } from 'react';
import { get, patch, type Page } from '../api';
import { money, when } from '../lib/format';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import './Orders.css';

interface Order {
  id: number; reference: string; status: string; total: number; notes: string | null; createdAt: string; name: string; phone: string; email: string | null;
  items: { name: string; price: number; quantity: number }[];
}
/** Status names, and the badge colour each one borrows from the repair statuses (ui.css). */
const LABELS: Record<string, string> = { placed: 'New', ready: 'Ready to collect', collected: 'Collected', cancelled: 'Cancelled' };
const COLOURS: Record<string, string> = { placed: 'requested', ready: 'ready', collected: 'completed', cancelled: 'cancelled' };

/** Products ordered on the website, to be paid for and collected at the shop. Cancelling puts the pieces back in stock. */
export function Orders() {
  const [status, setStatus] = useState('placed');
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(() => get<Page<Order>>(`/orders?page=${page}${status ? `&status=${status}` : ''}`), [status, page]);
  const act = useAction();
  const setTo = async (o: Order, s: string) => {
    if (s === 'cancelled' && !confirm(`Cancel order ${o.reference} for ${o.name}? The products go back in stock.`)) return;
    if (await act.run(() => patch(`/orders/${o.id}`, { status: s }), `${o.reference}: ${LABELS[s]}`)) reload();
  };
  const whatsapp = (o: Order) => `https://wa.me/91${o.phone}?text=${encodeURIComponent(o.status === 'ready'
    ? `Hello ${o.name}, your order ${o.reference} is ready to collect at Computer World. Total: ${money(o.total)}.`
    : `Hello ${o.name}, this is Computer World about your order ${o.reference}.`)}`;

  return (
    <div className="admin-page">
      <div className="admin-page__head admin-page__head--align-bottom">
        <h1 className="admin-page__title">Orders</h1>
        <LabeledField label="Show">
          <select className="admin-input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            {Object.entries(LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="">All</option>
          </select>
        </LabeledField>
      </div>
      <Message msg={act.msg} />
      {!data ? <Loading error={error} />
        : data.items.length === 0 ? <Card><p className="admin-muted">No orders here.</p></Card>
          : data.items.map((o) => {
            const open = ['placed', 'ready'].includes(o.status);
            return (
              <Card key={o.id}>
                <div className="order">
                  <div>
                    <p className="order__title">{o.reference} <span className={`badge badge--${COLOURS[o.status]}`}>{LABELS[o.status]}</span></p>
                    <p>{o.name} · <a className="link" href={`tel:+91${o.phone}`}>{o.phone}</a>{o.email && <> · {o.email}</>}</p>
                    <p className="admin-muted">{when(o.createdAt)}</p>
                  </div>
                  <div className="admin-buttons">
                    <a className="admin-btn admin-btn--line" target="_blank" rel="noreferrer" href={whatsapp(o)}>WhatsApp</a>
                    {o.status === 'placed' && <button className="admin-btn admin-btn--primary" disabled={act.busy} onClick={() => setTo(o, 'ready')}>Ready to collect</button>}
                    {open && <button className="admin-btn admin-btn--line" disabled={act.busy} onClick={() => setTo(o, 'collected')}>Paid and collected</button>}
                    {open && <button className="admin-btn admin-btn--danger" disabled={act.busy} onClick={() => setTo(o, 'cancelled')}>Cancel order</button>}
                  </div>
                </div>
                <ul className="order__items">
                  {o.items.map((i) => <li key={i.name} className="order__item"><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}
                  <li className="order__item order__item--total"><span>Total</span><span>{money(o.total)}</span></li>
                </ul>
                {o.notes && <p className="order__notes">Note: {o.notes}</p>}
              </Card>
            );
          })}
      {data && data.total > data.pageSize && (
        <div className="admin-buttons">
          <button className="admin-btn admin-btn--line" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button>
          <button className="admin-btn admin-btn--line" disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>Older</button>
        </div>
      )}
    </div>
  );
}
