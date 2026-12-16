import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { business, centres, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import { Logo } from './Logo';
import './Footer.css';

export function Footer() {
  const { t } = useLang();
  const pages: [string, string][] = [
    ['/', t.nav.home], ['/epson-service-center', t.nav.epson], ['/hp-service-center', t.nav.hp],
    ['/book-appointment', t.nav.book], ['/track-service', t.nav.track],
  ];
  // Social links appear once they are filled in config/business.ts.
  const social = Object.entries(business.social).filter(([, url]) => url);

  return (
    <footer className="site-footer on-dark">
      <div className="wrap site-footer__grid">
        <div className="site-footer__about">
          <Logo />
          <p className="site-footer__note">{t.footer.trademarks}</p>
        </div>
        <nav aria-label={t.footer.visit}>
          {pages.map(([to, label]) => <Link key={to} to={to} className="site-footer__page">{label}</Link>)}
        </nav>
        <div>
          <a href={`tel:${business.phone}`} className="site-footer__contact"><Phone size={18} />{formatPhone(business.phone)}</a>
          {centres.epson.phone && <a href={`tel:${centres.epson.phone}`} className="site-footer__contact"><Phone size={18} />{formatPhone(centres.epson.phone)} (Epson)</a>}
          {business.email && <a href={`mailto:${business.email}`} className="site-footer__contact site-footer__contact--email"><Mail size={18} className="site-footer__icon" />{business.email}</a>}
          {social.map(([name, url]) => <a key={name} href={url!} target="_blank" rel="noreferrer" className="site-footer__social">{name}</a>)}
        </div>
      </div>
    </footer>
  );
}
