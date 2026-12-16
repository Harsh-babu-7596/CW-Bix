import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Droplets, Headphones, Keyboard, Laptop, MemoryStick, Monitor, PcCase, Printer, Router, type LucideIcon } from 'lucide-react';
import { waLink } from '../../config/business';
import { productCategories } from '../../config/services';
import { useLang } from '../../i18n';
import { Circuit } from '../../components/art/Circuit';
import './ProductsSection.css';

/** One icon per entry in productCategories (config/services.ts), in the same order. */
const productIcons: LucideIcon[] = [Laptop, PcCase, Printer, Monitor, Keyboard, MemoryStick, Router, Droplets, Headphones];

/** Product categories as tabs on the left, the chosen one in a dark panel on the right. */
export function ProductsSection({ onEnquire }: { onEnquire: (message: string) => void }) {
  const { t, tr } = useLang();
  const [at, setAt] = useState(0);
  const item = productCategories[at], Icon = productIcons[at];
  const message = `${t.products.msg} ${tr(item.name)}`;
  return (
    <section id="products" className="band products">
      <div className="wrap products__grid">
        <div>
          <h2>{t.products.title}</h2>
          <p className="products__text">{t.products.text}</p>
          <div className="products__tabs">
            {productCategories.map((p, i) => (
              <button key={p.slug} aria-pressed={i === at} aria-controls="product-panel" onClick={() => setAt(i)} className="product-tab">
                {tr(p.name)}<ArrowRight size={20} className="product-tab__arrow" />
              </button>
            ))}
          </div>
        </div>
        <div id="product-panel" aria-live="polite" className="product-panel on-dark">
          <Circuit className="product-panel__circuit" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={item.slug} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
              <Icon className="product-panel__icon" strokeWidth={0.9} aria-hidden />
              <h3 className="product-panel__title">{tr(item.name)}</h3>
              <p className="product-panel__note">{tr(item.note)}</p>
              <div className="product-panel__actions">
                <a className="btn btn-light" href={waLink(message)} target="_blank" rel="noreferrer">{t.products.ask}</a>
                <a className="btn btn-line-dark" href="#contact" onClick={() => onEnquire(`${message}. `)}>{t.products.write}</a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
