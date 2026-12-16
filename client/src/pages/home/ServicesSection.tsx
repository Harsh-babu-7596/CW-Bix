import { Link } from 'react-router-dom';
import { bookingPath, waLink } from '../../config/business';
import { serviceBySlug } from '../../config/services';
import { useLang } from '../../i18n';
import { ServiceArt } from '../../components/art/ServiceArt';
import { Tilt } from '../../components/common/Tilt';
import './ServicesSection.css';

type Tone = 'sky' | 'blue' | 'mist' | 'graphite' | 'navy';
const darkTones: Tone[] = ['blue', 'graphite', 'navy'];

/**
 * The service cards, in order. `span` is the width on desktop's 12-column grid;
 * `wide` cards put the picture beside the text and take the full width on tablets.
 */
const cards: { slug: string; span: 4 | 5 | 7 | 12; tone: Tone; wide: boolean }[] = [
  { slug: 'computer-repair', span: 7, tone: 'sky', wide: true },
  { slug: 'printer-repair', span: 5, tone: 'blue', wide: false },
  { slug: 'toner-refill', span: 4, tone: 'mist', wide: false },
  { slug: 'hardware-upgrade', span: 4, tone: 'mist', wide: false },
  { slug: 'custom-pc', span: 4, tone: 'graphite', wide: false },
  { slug: 'software-support', span: 5, tone: 'mist', wide: false },
  { slug: 'networking', span: 7, tone: 'sky', wide: true },
  { slug: 'computer-sales', span: 12, tone: 'navy', wide: true },
];

function ServiceCard({ slug, span, tone, wide }: (typeof cards)[number]) {
  const { t, tr } = useLang();
  const name = tr(serviceBySlug(slug)!.name);
  const dark = darkTones.includes(tone);
  const classes = ['service-card', `service-card--${tone}`, wide && 'service-card--wide', `service-card--span-${span}`, dark && 'service-card--dark on-dark'];
  return (
    <Tilt className={classes.filter(Boolean).join(' ')}>
      <article className="service-card__body">
        <ServiceArt slug={slug} className="service-card__art" />
        <div className="service-card__content">
          <h3 className="service-card__title">{name}</h3>
          <p className="service-card__text">{t.services.items[slug]}</p>
          <div className="service-card__actions">
            <Link to={bookingPath('computer-world', slug)} aria-label={`${t.services.book}: ${name}`} className={`btn ${dark ? 'btn-light' : 'btn-primary'} service-card__book`}>{t.services.book}</Link>
            <a href={waLink(`${t.wa.service} ${name}`)} target="_blank" rel="noreferrer" aria-label={`${t.services.ask}: ${name}`} className="service-card__ask">{t.services.ask}</a>
          </div>
        </div>
      </article>
    </Tilt>
  );
}

export function ServicesSection() {
  const { t } = useLang();
  return (
    <section id="services" className="band">
      <div className="wrap">
        <h2 className="services__title">{t.services.title}</h2>
        <div className="services__grid">
          {cards.map((card) => <ServiceCard key={card.slug} {...card} />)}
        </div>
      </div>
    </section>
  );
}
