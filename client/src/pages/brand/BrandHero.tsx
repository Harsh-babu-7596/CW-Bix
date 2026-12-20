import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, ShieldCheck } from 'lucide-react';
import { bookingPath, business, centres, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import { inkColours } from '../../components/art/palette';
import { PrinterArt } from '../../components/art/PrinterArt';
import { SceneFront } from '../../components/scene/SceneFront';
import { SceneLight } from '../../components/scene/SceneLight';
import type { BrandId } from './BrandPage';
import './BrandHero.css';

export function BrandHero({ id }: { id: BrandId }) {
  const { t, tr } = useLang();
  const c = centres[id], b = t.brand[id], epson = id === 'epson';
  const [page, setPage] = useState(0);
  const phone = c.phone ?? business.phone;

  const text = (
    <div>
      <p className="brand-hero__eyebrow">{t.brand.operated}</p>
      <h1 className="brand-hero__title">{b.title}</h1>
      <p className="brand-hero__text">{b.text}</p>
      <div className="brand-hero__actions">
        <Link to={bookingPath(id)} className="btn btn-light">{b.cta}</Link>
        <a href={`tel:${phone}`} className="btn btn-line-dark"><Phone size={18} aria-hidden />{formatPhone(phone)}</a>
      </div>
      {/* Only the wording the service agreement allows, taken from config/business.ts */}
      {c.authorization && <p className="brand-hero__authorization"><ShieldCheck size={20} className="brand-hero__badge" aria-hidden />{tr(c.authorization)}.</p>}
    </div>
  );

  // Both pages: a close-up of the landscape in the centre's tone (Epson steel blue, HP graphite). The picture follows the mouse.
  return (
    <section className={`brand-hero live-scene brand-hero--${id} under-header on-dark`}>
      <SceneFront className="live-scene__picture brand-hero__picture" />
      <SceneLight />
      <div className="wrap brand-hero__grid">
        {text}
        {/* Prints a page when the visitor arrives, and again on every click. Only for fun, so screen readers skip it. */}
        <div className="art-live brand-hero__printer" aria-hidden="true" onClick={() => setPage(page + 1)}><PrinterArt key={page} kind={epson ? 'ink' : 'laser'} className="brand-hero__art" /></div>
      </div>
      {epson && <div className="brand-hero__inks" aria-hidden>{inkColours.map((c) => <i key={c} className="brand-hero__ink" style={{ background: c }} />)}</div>}
    </section>
  );
}
