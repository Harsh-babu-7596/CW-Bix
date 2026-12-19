import { useLang } from '../../i18n';
import './AboutSection.css';

/** Who the shop is, told over the landscape: a large statement, a short text, then the reasons to come. */
export function AboutSection() {
  const { t } = useLang();
  return (
    <section id="about" className="wrap about">
      <h2 className="about__title">{t.about.title}</h2>
      <p className="about__text">{t.about.text}</p>
      <ul className="about__points">
        {t.about.points.map(([title, text]) => (
          <li key={title} className="about__point">
            <h3>{title}</h3>
            <p className="about__point-text">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
