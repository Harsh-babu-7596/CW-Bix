import { CalendarCheck, Cpu, MapPin, MonitorSmartphone, ShieldCheck, Store, type LucideIcon } from 'lucide-react';
import { useLang } from '../../i18n';
import './AboutSection.css';

/** One icon per point in t.about.points, in the same order. */
const aboutIcons: LucideIcon[] = [MapPin, MonitorSmartphone, ShieldCheck, Cpu, CalendarCheck, Store];

export function AboutSection() {
  const { t } = useLang();
  return (
    <section id="about" className="band">
      <div className="wrap about__grid">
        <div className="about__intro">
          <h2>{t.about.title}</h2>
          <p className="about__text">{t.about.text}</p>
        </div>
        <ul className="about__points">
          {t.about.points.map(([title, text], i) => {
            const Icon = aboutIcons[i];
            return (
              <li key={title} className="about__point">
                <Icon size={30} strokeWidth={1.5} className="about__icon" aria-hidden />
                <h3 className="about__point-title">{title}</h3>
                <p className="about__point-text">{text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
