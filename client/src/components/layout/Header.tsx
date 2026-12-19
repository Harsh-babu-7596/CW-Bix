import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Phone, X } from 'lucide-react';
import { business, formatPhone } from '../../config/business';
import { useLang } from '../../i18n';
import { LangSwitch } from './LangSwitch';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { useBookingTarget } from './navigation';
import './Header.css';

/** Section links (/#...) are plain links; page links show which page is open. */
function NavItem({ to, label, className }: { to: string; label: string; className: string }) {
  if (to.includes('#') || to === '/') return <Link to={to} className={className}>{label}</Link>;
  return <NavLink to={to} className={({ isActive }) => `${className}${isActive ? ' is-active' : ''}`}>{label}</NavLink>;
}

/** Where the bar is over the picture that opens most pages (class "under-header"): at its top, further down in it, or past it. */
function useScenePosition(key: string) {
  const [position, setPosition] = useState<'top' | 'inside' | 'past'>('top');
  useEffect(() => {
    const update = () => {
      const scene = document.querySelector('.under-header');
      setPosition(scene && scene.getBoundingClientRect().bottom < 80 ? 'past' : scrollY > 60 ? 'inside' : 'top');
    };
    update();
    addEventListener('scroll', update, { passive: true });
    return () => removeEventListener('scroll', update);
  }, [key]);
  return position;
}

/**
 * Sticky top bar. The shop's phone number is always one tap away (a must for a repair service),
 * and "Book Appointment" is the one filled button. Below 1280 px the links move into a full-screen menu.
 * Over the picture that opens most pages it is transparent (see Header.css); everywhere else it is solid.
 */
export function Header() {
  const { t } = useLang();
  const location = useLocation();
  const book = useBookingTarget();
  const [open, setOpen] = useState(false);
  const position = useScenePosition(location.pathname);
  const toggle = useRef<HTMLButtonElement>(null);

  // Close the menu after navigating.
  useEffect(() => setOpen(false), [location]);
  // While the menu is open: no page scrolling behind it, and Escape closes it.
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.body.style.overflow = 'hidden';
    addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', key); };
  }, [open]);

  const links: [string, string][] = [
    ['/', t.nav.home], ['/#products', t.nav.products], ['/#services', t.nav.services],
    ['/epson-service-center', t.nav.epson], ['/hp-service-center', t.nav.hp], ['/#about', t.nav.about], ['/#contact', t.nav.contact],
  ];

  return (
    <header className={`site-header skin site-header--${open ? 'open' : position}`}>
      <div className="site-header__bar">
        <Link to="/" aria-label={business.name}><Logo /></Link>
        <nav aria-label="Main" className="site-header__nav">
          {links.map(([to, label]) => <NavItem key={to} to={to} label={label} className="site-header__link" />)}
        </nav>
        <div className="site-header__actions">
          <a href={`tel:${business.phone}`} className="site-header__call" aria-label={`${t.common.call} ${formatPhone(business.phone)}`}>
            <Phone size={18} aria-hidden /><span className="site-header__call-number">{formatPhone(business.phone)}</span>
          </a>
          <ThemeToggle className="site-header__theme" />
          <LangSwitch />
          <Link to={book} className="btn btn-accent site-header__book">{t.nav.book}</Link>
          <button ref={toggle} className="site-header__toggle" aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label="Main" className="mobile-menu"
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            {links.map(([to, label]) => <NavItem key={to} to={to} label={label} className="mobile-menu__link" />)}
            <NavItem to="/track-service" label={t.nav.track} className="mobile-menu__link" />
            {/* On phones the dark-mode switch lives here; from 640 px it is an icon in the header bar */}
            <ThemeToggle withLabel className="mobile-menu__theme" />
            <Link to={book} className="btn btn-accent mobile-menu__book">{t.nav.book}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
