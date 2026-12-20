import { useState } from 'react';
import { Droplets, Headphones, Keyboard, Laptop, MemoryStick, Monitor, PcCase, Printer, Router, ShoppingCart, type LucideIcon } from 'lucide-react';
import { waLink } from '../../config/business';
import { productCategories } from '../../config/services';
import { useLang } from '../../i18n';
import { cartLines, cartTotal, useCart } from '../../lib/cart';
import { useLiveSite, type LiveProduct } from '../../lib/live';
import { formatMoney } from '../../lib/util';
import { CartDialog } from './shop/CartDialog';
import { ProductCard } from './shop/ProductCard';
import './ProductsSection.css';

/** One icon per entry in productCategories (config/services.ts), in the same order. */
const productIcons: LucideIcon[] = [Laptop, PcCase, Printer, Monitor, Keyboard, MemoryStick, Router, Droplets, Headphones];

/** Shown until the visitor chooses: the first category with something to buy, or else with any product, or else the first. */
function firstCategory(products: LiveProduct[]) {
  const having = (list: LiveProduct[]) => productCategories.findIndex((c) => list.some((p) => p.category === c.slug));
  return [having(products.filter((p) => p.canOrder > 0)), having(products)].find((i) => i >= 0) ?? 0;
}

/**
 * The shop: categories on the left, their products on the right, and the cart.
 * Products, prices and stock come from the admin area. A category without products shows how to ask for them.
 */
export function ProductsSection({ onEnquire }: { onEnquire: (message: string) => void }) {
  const { t, tr } = useLang();
  const products = useLiveSite()?.products ?? [];
  const { cart, set, clear } = useCart();
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  const at = picked ?? firstCategory(products);
  const category = productCategories[at], Icon = productIcons[at];
  const shown = products.filter((p) => p.category === category.slug);
  const message = `${t.products.msg} ${tr(category.name)}`;
  const lines = cartLines(cart, products), count = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <section id="products" className="products">
      <div className="wrap">
        <h2>{t.products.title}</h2>
        <p className="products__text">{t.products.text}</p>
        <div className="products__grid">
          <div className="products__tabs">
            {productCategories.map((p, i) => (
              <button type="button" key={p.slug} aria-pressed={i === at} aria-controls="product-panel" onClick={() => setPicked(i)} className="product-tab">{tr(p.name)}</button>
            ))}
          </div>
          <div id="product-panel">
            {shown.length > 0 ? (
              <ul className="products__list">
                {shown.map((p) => <ProductCard key={p.id} product={p} quantity={lines.find((l) => l.product.id === p.id)?.quantity ?? 0} onQuantity={(n) => set(p.id, n)} />)}
              </ul>
            ) : (
              <div className="product-panel">
                <Icon className="product-panel__icon" strokeWidth={0.5} aria-hidden />
                <h3 className="product-panel__title">{tr(category.name)}</h3>
                <p className="product-panel__note">{tr(category.note)}</p>
                <div className="product-panel__actions">
                  <a className="btn btn-line" href={waLink(message)} target="_blank" rel="noreferrer">{t.products.ask}</a>
                  <a className="btn btn-line" href="#contact" onClick={() => onEnquire(`${message}. `)}>{t.products.write}</a>
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Stays at the bottom of the screen while the visitor looks through the products */}
        {count > 0 && (
          <button type="button" className="btn btn-accent products__cart" onClick={() => setOpen(true)}>
            <ShoppingCart size={18} aria-hidden />{t.shop.open} ({count}) · {formatMoney(cartTotal(lines))}
          </button>
        )}
      </div>
      {open && <CartDialog lines={lines} onQuantity={set} onOrdered={clear} onClose={() => setOpen(false)} />}
    </section>
  );
}
