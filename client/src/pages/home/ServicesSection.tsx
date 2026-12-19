import { Link } from 'react-router-dom';
import { bookingPath, waLink } from '../../config/business';
import { serviceBySlug } from '../../config/services';
import { useLang } from '../../i18n';
import { ServiceArt } from '../../components/art/ServiceArt';
import './ServicesSection.css';

/** The services shown on the home page, in order. Each links to booking with that service chosen. */
const homeServices = ['computer-repair', 'printer-repair', 'toner-refill', 'hardware-upgrade', 'custom-pc', 'software-support', 'networking', 'computer-sales'];

function ServiceCard({ slug }: { slug: string }) {
  const { t, tr } = useLang();
  const name = tr(serviceBySlug(slug)!.name);
  return (
    <article className="service-card">
      <div className="service-card__picture"><ServiceArt slug={slug} className="service-card__art" /></div>
      <div className="service-card__content">
        <h3 className="service-card__title">{name}</h3>
        <p className="service-card__text">{t.services.items[slug]}</p>
        <div className="service-card__actions">
          <Link to={bookingPath('computer-world', slug)} aria-label={`${t.services.book}: ${name}`} className="btn btn-primary service-card__book">{t.services.book}</Link>
          <a href={waLink(`${t.wa.service} ${name}`)} target="_blank" rel="noreferrer" aria-label={`${t.services.ask}: ${name}`} className="service-card__ask">{t.services.ask}</a>
        </div>
      </div>
    </article>
  );
}

export function ServicesSection() {
  const { t } = useLang();
  return (
    <section id="services" className="band">
      <div className="wrap">
        <h2 className="services__title">{t.services.title}</h2>
        <div className="services__grid">
          {homeServices.map((slug) => <ServiceCard key={slug} slug={slug} />)}
        </div>
      </div>
    </section>
  );
}
