import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { bookingPath, business, centres, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import { inkColours } from '../../components/art/palette';
import { PrinterArt } from '../../components/art/PrinterArt';
import type { BrandId } from './BrandPage';
import './BrandHero.css';

export function BrandHero({ id }: { id: BrandId }) {
  const { t, tr } = useLang();
  const c = centres[id], b = t.brand[id], epson = id === 'epson';
  const phone = c.phone ?? business.phone;

  const text = (
    <div>
      <p className="brand-hero__eyebrow">{t.brand.operated}</p>
      <h1 className="brand-hero__title">{b.title}</h1>
      <p className="brand-hero__text">{b.text}</p>
      <div className="brand-hero__actions">
        <Link to={bookingPath(id)} className={`btn ${epson ? 'btn-light' : 'btn-primary'}`}>{b.cta}</Link>
        <a href={`tel:${phone}`} className={`btn ${epson ? 'btn-line-dark' : 'btn-line'}`}><Phone size={18} />{formatPhone(phone)}</a>
      </div>
      {/* Only the wording the service agreement allows, taken from config/business.ts */}
      {c.authorization && <p className="brand-hero__authorization">{tr(c.authorization)}.</p>}
    </div>
  );

  if (epson) {
    return (
      <section className="brand-hero brand-hero--epson on-dark">
        <div className="wrap brand-hero__grid">
          {text}
          <PrinterArt className="brand-hero__art" />
        </div>
        <div className="brand-hero__inks" aria-hidden>{inkColours.map((c) => <i key={c} className="brand-hero__ink" style={{ background: c }} />)}</div>
      </section>
    );
  }
  return (
    <section className="brand-hero brand-hero--hp">
      <div className="brand-hero__slant" />
      <div className="wrap brand-hero__grid">
        {text}
        <PrinterArt kind="laser" className="brand-hero__art" />
      </div>
    </section>
  );
}
