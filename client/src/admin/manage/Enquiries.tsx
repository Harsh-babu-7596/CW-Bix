import { useState } from 'react';
import { get, patch, type Page } from '../api';
import { when } from '../lib/format';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import './Enquiries.css';

interface Enquiry { id: number; name: string; phone: string; email: string | null; topic: string; product: string | null; message: string; status: string; createdAt: string }

/** Messages from the website's contact form. Mark them contacted or closed once handled. */
export function Enquiries() {
  const [status, setStatus] = useState('new');
  const { data, error, reload } = useLoad(() => get<Page<Enquiry>>(`/enquiries?${status ? `status=${status}` : ''}`), [status]);
  const act = useAction();
  const setTo = async (id: number, s: string) => { if (await act.run(() => patch(`/enquiries/${id}`, { status: s }))) reload(); };
  const whatsapp = (e: Enquiry) => `https://wa.me/91${e.phone}?text=${encodeURIComponent(`Hello ${e.name}, this is Computer World replying to your enquiry.`)}`;

  return (
    <div className="admin-page">
      <div className="admin-page__head admin-page__head--align-bottom">
        <h1 className="admin-page__title">Enquiries</h1>
        <LabeledField label="Show">
          <select className="admin-input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option><option value="">All</option>
          </select>
        </LabeledField>
      </div>
      <Message msg={act.msg} />
      {!data ? <Loading error={error} />
        : data.items.length === 0 ? <Card><p className="admin-muted">No enquiries here.</p></Card>
          : data.items.map((e) => (
            <Card key={e.id}>
              <div className="enquiry">
                <div>
                  <p className="enquiry__from">{e.name} · <a className="link" href={`tel:+91${e.phone}`}>{e.phone}</a>{e.email && <> · {e.email}</>}</p>
                  <p className="enquiry__meta">{when(e.createdAt)} · {e.topic}{e.product && ` · ${e.product}`} · {e.status}</p>
                </div>
                <div className="admin-buttons">
                  <a className="admin-btn admin-btn--line" target="_blank" rel="noreferrer" href={whatsapp(e)}>WhatsApp</a>
                  {e.status !== 'contacted' && <button className="admin-btn admin-btn--line" disabled={act.busy} onClick={() => setTo(e.id, 'contacted')}>Mark contacted</button>}
                  {e.status !== 'closed' && <button className="admin-btn admin-btn--line" disabled={act.busy} onClick={() => setTo(e.id, 'closed')}>Close</button>}
                </div>
              </div>
              <p className="enquiry__message">{e.message}</p>
            </Card>
          ))}
    </div>
  );
}
