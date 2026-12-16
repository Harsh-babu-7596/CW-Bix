import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../i18n';
import { inkColours } from '../../components/art/palette';
import { PrinterArt } from '../../components/art/PrinterArt';
import { Reveal } from '../../components/common/Reveal';
import './CentresSection.css';

function CentrePanel({ brand, decoration, art, title, text, cta }: {
  brand: 'epson' | 'hp'; decoration: ReactNode; art: ReactNode; title: string; text: string; cta: ReactNode;
}) {
  return (
    <div className={`home-centre home-centre--${brand}`}>
      {decoration}
      <div className="home-centre__inner">
        {art}
        <h2 className="home-centre__title">{title}</h2>
        <p className="home-centre__text">{text}</p>
        {cta}
      </div>
    </div>
  );
}

/** Two halves: Epson (blue) and HP (graphite), each linking to its own page. */
export function CentresSection() {
  const { t } = useLang();
  return (
    <section className="home-centres on-dark">
      <CentrePanel brand="epson"
        decoration={<div className="home-centre__inks">{inkColours.map((c) => <i key={c} className="home-centre__ink" style={{ background: c }} />)}</div>}
        art={<Reveal><PrinterArt className="home-centre__art" /></Reveal>}
        title={t.centres.epsonTitle} text={t.centres.epsonText}
        cta={<Link to="/epson-service-center" className="btn btn-light home-centre__cta">{t.centres.epsonCta}</Link>} />
      <CentrePanel brand="hp"
        decoration={<div className="home-centre__shape" />}
        art={<Reveal delay={0.1}><PrinterArt kind="laser" className="home-centre__art" /></Reveal>}
        title={t.centres.hpTitle} text={t.centres.hpText}
        cta={<Link to="/hp-service-center" className="btn btn-primary home-centre__cta">{t.centres.hpCta}</Link>} />
    </section>
  );
}
