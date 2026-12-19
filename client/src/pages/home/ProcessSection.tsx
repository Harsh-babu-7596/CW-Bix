import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { useLang } from '../../i18n';
import './ProcessSection.css';

/** Numbered repair steps joined by a line (down on phones, across on desktop). */
export function ProcessSection() {
  const { t } = useLang();
  return (
    <section className="band process">
      <div className="wrap">
        <h2>{t.process.title}</h2>
        <ol className="process__steps">
          {t.process.steps.map(([title, text], i) => (
            <li key={title} className="process__step">
              <span className="process__number" aria-hidden>{i + 1}</span>
              <h3 className="process__title">{title}</h3>
              <p className="process__text">{text}</p>
            </li>
          ))}
        </ol>
        <Link to="/book-appointment" className="btn btn-primary process__cta"><Wrench size={18} aria-hidden />{t.nav.book}</Link>
      </div>
    </section>
  );
}
