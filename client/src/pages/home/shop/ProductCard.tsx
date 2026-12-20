import { Package } from 'lucide-react';
import { waLink } from '../../../config/business';
import { useLang } from '../../../i18n';
import type { LiveProduct } from '../../../lib/live';
import { formatMoney } from '../../../lib/util';
import { Quantity } from './Quantity';
import './ProductCard.css';

/** One product: price with "Add to cart" when it can be bought online, otherwise "Ask on WhatsApp". */
export function ProductCard({ product: p, quantity, onQuantity }: { product: LiveProduct; quantity: number; onQuantity: (n: number) => void }) {
  const { t, tr } = useLang();
  return (
    <li className="shop-card">
      <div className="shop-card__picture">
        {p.image ? <img src={p.image} alt="" width="250" height="250" loading="lazy" className="shop-card__image" /> : <Package strokeWidth={0.6} className="shop-card__icon" aria-hidden />}
      </div>
      <h3 className="shop-card__name">{p.name}</h3>
      {p.description && <p className="shop-card__text">{tr(p.description)}</p>}
      <div className="shop-card__buy">
        {p.price ? <p className="shop-card__price">{formatMoney(p.price)}</p> : null}
        {p.canOrder > 0
          ? quantity > 0
            ? <Quantity name={p.name} value={quantity} max={p.canOrder} onChange={onQuantity} />
            : <button type="button" className="btn btn-accent shop-card__add" aria-label={`${t.shop.add}: ${p.name}`} onClick={() => onQuantity(1)}>{t.shop.add}</button>
          : <>
            {p.price ? <p className="shop-card__sold-out">{t.shop.soldOut}</p> : null}
            <a className="btn btn-line shop-card__add" href={waLink(`${t.products.msg} ${p.name}`)} target="_blank" rel="noreferrer" aria-label={`${t.products.ask}: ${p.name}`}>{t.products.ask}</a>
          </>}
      </div>
    </li>
  );
}
