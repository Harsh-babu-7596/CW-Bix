import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import { business, centres, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import './HeroSection.css';

/**
 * Proof along the bottom of the first screen, using only facts already confirmed in config/business.ts:
 * the Epson authorisation wording, opening hours, location and phone. Nothing here may be invented.
 */
function Facts() {
  const { tr } = useLang();
  const shop = centres['computer-world'], epson = centres.epson;
  const items = [
    epson.authorization && { text: tr(epson.authorization) },
    shop.hours && { text: `${tr(shop.hours.days)}, ${shop.hours.time}` },
    shop.landmarkShort && { text: tr(shop.landmarkShort) },
    { text: formatPhone(business.phone), href: `tel:${business.phone}` },
  ].filter(Boolean) as { text: string; href?: string }[];
  return (
    <ul className="home-hero__facts">
      {items.map(({ text, href }) => <li key={text}>{href ? <a href={href} className="home-hero__phone">{text}</a> : text}</li>)}
    </ul>
  );
}

/** First screen: name of the game, two buttons, and the facts. The landscape behind it comes from Scene. */
export function HeroSection() {
  const { t } = useLang();
  return (
    <section className="wrap home-hero">
      <div className="home-hero__main">
        <h1 className="home-hero__title">{t.hero.title}</h1>
        <p className="home-hero__text">{t.hero.text}</p>
        <div className="home-hero__actions">
          <Link to="/book-appointment" className="btn btn-light">{t.hero.primary}</Link>
          <a href="#services" className="btn btn-line-dark">{t.hero.secondary}</a>
        </div>
      </div>
      <a href="#about" className="caps home-hero__discover">{t.hero.discover}<span className="ring"><ArrowDown size={18} strokeWidth={1.25} aria-hidden /></span></a>
      <Facts />
    </section>
  );
}
