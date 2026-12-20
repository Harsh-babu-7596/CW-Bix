import { Link } from 'react-router-dom';
import { useLang } from '../../i18n';
import { SceneFront } from '../../components/scene/SceneFront';
import { SceneLight } from '../../components/scene/SceneLight';
import './CentresSection.css';

function CentrePanel({ brand, to, title, text, cta }: { brand: 'epson' | 'hp'; to: string; title: string; text: string; cta: string }) {
  return (
    <div className={`home-centre live-scene home-centre--${brand}`}>
      <SceneFront className="live-scene__picture home-centre__picture" lazy />
      <SceneLight />
      <div className="home-centre__inner">
        <h2>{title}</h2>
        <p className="home-centre__text">{text}</p>
        <Link to={to} className="btn btn-line-dark">{cta}</Link>
      </div>
    </div>
  );
}

/** Two halves: Epson (blue) and HP (graphite), each linking to its own page. */
export function CentresSection() {
  const { t } = useLang();
  return (
    <section className="home-centres on-dark">
      <CentrePanel brand="epson" to="/epson-service-center" title={t.centres.epsonTitle} text={t.centres.epsonText} cta={t.centres.epsonCta} />
      <CentrePanel brand="hp" to="/hp-service-center" title={t.centres.hpTitle} text={t.centres.hpText} cta={t.centres.hpCta} />
    </section>
  );
}
