import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { ReachUs } from '../../components/common/ReachUs';
import { centres } from '../../config/business';
import { useLang } from '../../i18n';
import type { OrderTracking } from '../../lib/api';
import { formatDateTime, formatMoney } from '../../lib/util';
import './TrackResult.css';

const stages: OrderTracking['status'][] = ['placed', 'ready', 'collected'];

/** Where an online order stands, with its products and where to collect it. */
export function OrderResult({ order, onReset }: { order: OrderTracking; onReset: () => void }) {
  const { t, tr, lang } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const at = stages.indexOf(order.status), shop = centres['computer-world'];
  return (
    <div className="track-result">
      <p className="track-result__label">{t.shop.current}</p>
      <h2 ref={heading} tabIndex={-1} className="track-result__status">{t.shop.statuses[order.status]}</h2>
      <p className="track-result__device">{order.reference}</p>
      <p className="track-result__when">{t.shop.placedOn}: {formatDateTime(order.placedAt, lang)}</p>
      <div className="track-result__columns">
        {order.status === 'cancelled' ? (
          <div className="track-result__cancelled"><p>{t.shop.cancelled}</p><ReachUs message={`${t.wa.messages.product} (${order.reference})`} /></div>
        ) : (
          <ol>
            {stages.map((s, i) => {
              const passed = i < at || order.status === 'collected', now = i === at;
              return (
                <li key={s} aria-current={now ? 'step' : undefined} className={`timeline-step ${[passed && 'is-done', now && 'is-now', !passed && !now && 'is-todo'].filter(Boolean).join(' ')}`}>
                  {i < stages.length - 1 && <i aria-hidden className={`timeline-step__line${passed && !now ? ' is-filled' : ''}`} />}
                  <span className="timeline-step__dot">{passed && <Check size={17} />}</span>
                  <span className="timeline-step__name">{t.shop.statuses[s]}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div>
          <ul>
            {order.items.map((i) => <li key={i.name} className="order-line"><span>{i.quantity} × {i.name}</span><span>{formatMoney(i.price * i.quantity)}</span></li>)}
            <li className="order-line order-line--total"><span>{t.shop.total}</span><span>{formatMoney(order.total)}</span></li>
          </ul>
          {['placed', 'ready'].includes(order.status) && <p className="track-result__when">{t.shop.payAtShop}<br />{t.shop.collect}: {tr(shop.name)}, {tr(shop.address!)}</p>}
        </div>
      </div>
      <button className="btn btn-line track-result__again" onClick={onReset}>{t.track.again}</button>
    </div>
  );
}
