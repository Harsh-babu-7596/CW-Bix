import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { bookingPath } from '../../config/business';
import { useLang } from '../../i18n';
import type { BrandId } from './BrandPage';
import './BrandServices.css';

/** What each centre repairs. Every item opens booking with that service chosen. Epson: two columns; HP: four. */
export function BrandServices({ id }: { id: BrandId }) {
  const { t } = useLang();
  const items = t.brand[id].items;
  return (
    <section className="band">
      <div className="wrap">
        <h2>{t.brand.servicesTitle}</h2>
        {id === 'epson' ? (
          <div className="epson-services">
            {items.map(([title, text, slug]) => (
              <Link key={slug} to={bookingPath(id, slug)} className="epson-service">
                <span>
                  <span className="epson-service__title">{title}</span>
                  <span className="epson-service__text">{text}</span>
                </span>
                <span className="ring brand-services__arrow"><ArrowRight size={17} strokeWidth={1.25} aria-label={t.services.book} /></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="hp-services">
            {items.map(([title, text, slug]) => (
              <Link key={slug} to={bookingPath(id, slug)} className="hp-service">
                <span className="hp-service__title">{title}</span>
                <span className="hp-service__text">{text}</span>
                <span className="ring brand-services__arrow"><ArrowRight size={17} strokeWidth={1.25} aria-label={t.services.book} /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
