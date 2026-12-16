import { waLink } from '../../config/business';
import { epsonPrinters } from '../../config/services';
import { useLang } from '../../i18n';
import { useLiveSite } from '../../lib/live';
import './EpsonPrinters.css';

interface Printer { key: string; name: string; image: string | null; does: string; price: number | null }

/** Printers from the admin's product list once the server answers; the built-in list is shown until then. */
function usePrinters(): Printer[] {
  const { tr } = useLang();
  const live = useLiveSite();
  if (live) {
    return live.products.filter((p) => p.category === 'printers' && p.brand === 'Epson')
      .map((p) => ({ key: String(p.id), name: p.name, image: p.image, does: p.description ? tr(p.description) : '', price: p.price }));
  }
  return epsonPrinters.map((p) => ({ key: p.model, name: `Epson ${p.model}`, image: `/images/products/${p.img}.webp`, does: p.does, price: null }));
}

/** Epson printers sold at the shop. A price shows only when the shop has entered one. */
export function EpsonPrinters() {
  const { t } = useLang();
  const printers = usePrinters();
  return (
    <section className="band epson-printers">
      <div className="wrap">
        <h2>{t.brand.printersTitle}</h2>
        <p className="epson-printers__intro">{t.brand.printersText}</p>
        <ul className="epson-printers__list">
          {printers.map((p) => (
            <li key={p.key} className="epson-printer">
              {p.image
                ? <img src={p.image} alt={p.name} width="250" height="250" loading="lazy" className="epson-printer__image" />
                : <div className="epson-printer__image epson-printer__image--empty" />}
              <h3 className="epson-printer__name">{p.name.replace(/^Epson /, '')}</h3>
              <p className="epson-printer__does">{p.does}</p>
              {p.price !== null && <p className="epson-printer__price">₹{p.price.toLocaleString('en-IN')}</p>}
              <a href={waLink(`${t.products.msg} ${p.name}`)} target="_blank" rel="noreferrer" aria-label={`${t.products.ask}: ${p.name}`} className="link epson-printer__ask">{t.products.ask}</a>
            </li>
          ))}
        </ul>
        <p className="epson-printers__credit">{t.brand.photoCredit}</p>
      </div>
    </section>
  );
}
