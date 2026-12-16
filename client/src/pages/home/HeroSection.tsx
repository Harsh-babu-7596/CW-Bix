import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useLang } from '../../i18n';
import { Circuit } from '../../components/art/Circuit';
import { HeroVisual } from '../../components/art/HeroVisual';
import './HeroSection.css';

export function HeroSection() {
  const { t } = useLang();
  return (
    <section className="home-hero on-dark">
      <Circuit className="home-hero__circuit" />
      <div className="wrap home-hero__grid">
        <div>
          <h1>{t.hero.title}</h1>
          <p className="home-hero__text">{t.hero.text}</p>
          <div className="home-hero__actions">
            <Link to="/book-appointment" className="btn btn-primary">{t.hero.primary}</Link>
            <a href="#services" className="btn btn-line-dark">{t.hero.secondary}</a>
          </div>
          <p className="home-hero__centres">
            <Link to="/epson-service-center" className="home-hero__centre-link"><Printer size={19} className="home-hero__centre-icon" />{t.hero.epson}</Link>
            <Link to="/hp-service-center" className="home-hero__centre-link"><Printer size={19} className="home-hero__centre-icon" />{t.hero.hp}</Link>
          </p>
        </div>
        <HeroVisual className="home-hero__visual" />
      </div>
    </section>
  );
}
