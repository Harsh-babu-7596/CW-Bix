import { Link } from 'react-router-dom';
import { Clock, MapPin, Phone, Printer, ShieldCheck } from 'lucide-react';
import { business, centres, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import { DeskArt } from '../../components/art/DeskArt';
import './HeroSection.css';

/**
 * Proof right under the headline, using only facts already confirmed in config/business.ts:
 * the Epson authorisation wording, opening hours, location and phone. Nothing here may be invented.
 */
function TrustStrip() {
  const { tr } = useLang();
  const shop = centres['computer-world'], epson = centres.epson;
  const items = [
    epson.authorization && { icon: ShieldCheck, text: tr(epson.authorization) },
    shop.hours && { icon: Clock, text: `${tr(shop.hours.days)}, ${shop.hours.time}` },
    shop.landmarkShort && { icon: MapPin, text: tr(shop.landmarkShort) },
    { icon: Phone, text: formatPhone(business.phone), href: `tel:${business.phone}` },
  ].filter(Boolean) as { icon: typeof Clock; text: string; href?: string }[];
  return (
    <ul className="trust-strip">
      {items.map(({ icon: Icon, text, href }) => (
        <li key={text} className="trust-strip__item">
          <Icon size={20} className="trust-strip__icon" aria-hidden />
          {href ? <a href={href} className="trust-strip__link">{text}</a> : <span>{text}</span>}
        </li>
      ))}
    </ul>
  );
}

export function HeroSection() {
  const { t } = useLang();
  return (
    <section className="home-hero">
      <div className="home-hero__main on-dark">
        <div className="wrap home-hero__grid">
          <div>
            <h1>{t.hero.title}</h1>
            <p className="home-hero__text">{t.hero.text}</p>
            <div className="home-hero__actions">
              <Link to="/book-appointment" className="btn btn-accent">{t.hero.primary}</Link>
              <a href="#services" className="btn btn-line-dark">{t.hero.secondary}</a>
            </div>
            <p className="home-hero__centres">
              <Link to="/epson-service-center" className="home-hero__centre-link"><Printer size={19} aria-hidden />{t.hero.epson}</Link>
              <Link to="/hp-service-center" className="home-hero__centre-link"><Printer size={19} aria-hidden />{t.hero.hp}</Link>
            </p>
          </div>
          {/* Only the printer's paper moves (one meaningful animation); see styles/animations.css */}
          <div role="img" aria-label={t.hero.sceneAlt} className="home-hero__visual art-live">
            <DeskArt className="home-hero__art" />
          </div>
        </div>
      </div>
      <div className="wrap"><TrustStrip /></div>
    </section>
  );
}
