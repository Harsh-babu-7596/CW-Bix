import { Minus, Plus } from 'lucide-react';
import { useLang } from '../../../i18n';
import './Quantity.css';

/** − 2 + : going below one takes the product out of the cart. */
export function Quantity({ name, value, max, onChange }: { name: string; value: number; max: number; onChange: (n: number) => void }) {
  const { t } = useLang();
  return (
    <div role="group" aria-label={name} className="quantity">
      <button type="button" aria-label={value === 1 ? t.shop.remove : t.shop.less} onClick={() => onChange(value - 1)} className="quantity__button"><Minus size={16} aria-hidden /></button>
      <output className="quantity__value">{value}</output>
      <button type="button" aria-label={t.shop.more} disabled={value >= max} onClick={() => onChange(value + 1)} className="quantity__button"><Plus size={16} aria-hidden /></button>
    </div>
  );
}
