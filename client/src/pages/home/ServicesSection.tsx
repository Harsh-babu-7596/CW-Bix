import { Link } from 'react-router-dom';
import { ArrowRight, AppWindow, Cpu, Laptop, Network, PaintBucket, PcCase, Printer, ShoppingBag, type LucideIcon } from 'lucide-react';
import { bookingPath, waLink } from '../../config/business';
import { serviceBySlug } from '../../config/services';
import { useLang } from '../../i18n';
import './ServicesSection.css';

/** The services shown on the home page, in order. Each links to booking with that service chosen. */
const homeServices: [slug: string, icon: LucideIcon][] = [
  ['computer-repair', Laptop], ['printer-repair', Printer], ['toner-refill', PaintBucket], ['hardware-upgrade', Cpu],
  ['custom-pc', PcCase], ['software-support', AppWindow], ['networking', Network], ['computer-sales', ShoppingBag],
];

function ServiceCard({ slug, icon: Icon }: { slug: string; icon: LucideIcon }) {
  const { t, tr } = useLang();
  const name = tr(serviceBySlug(slug)!.name);
  return (
    <article className="service-card">
      <Icon className="service-card__icon" strokeWidth={0.9} aria-hidden />
      <h3>{name}</h3>
      <p className="service-card__text">{t.services.items[slug]}</p>
      <div className="service-card__actions">
        <Link to={bookingPath('computer-world', slug)} aria-label={`${t.services.book}: ${name}`} className="caps service-card__book">
          <span className="ring"><ArrowRight size={17} strokeWidth={1.25} aria-hidden /></span>{t.services.book}
        </Link>
        <a href={waLink(`${t.wa.service} ${name}`)} target="_blank" rel="noreferrer" aria-label={`${t.services.ask}: ${name}`} className="service-card__ask">{t.services.ask}</a>
      </div>
    </article>
  );
}

export function ServicesSection() {
  const { t } = useLang();
  return (
    <section id="services" className="services">
      <div className="wrap">
        <h2 className="services__title">{t.services.title}</h2>
        <div className="services__grid">
          {homeServices.map(([slug, icon]) => <ServiceCard key={slug} slug={slug} icon={icon} />)}
        </div>
      </div>
    </section>
  );
}
