import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { bookingPath, business, centres, formatPhone, waLink } from '../config/business';
import { useLang } from '../i18n';

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-base min-[360px]:text-lg font-semibold tracking-tight whitespace-nowrap text-white sm:text-xl [font-stretch:112%]">
      <svg viewBox="0 0 34 28" className="h-7 w-8 shrink-0" fill="none" aria-hidden="true"><rect x="5" y="2" width="24" height="17" rx="3" stroke="#fff" strokeWidth="2.600" /><path d="M1.500 25h31" stroke="#6ea8ff" strokeWidth="3" strokeLinecap="round" /></svg>
      {business.name}
    </span>
  );
}

function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.nav.language} className="flex rounded-full border border-white/30 p-0.5 text-sm font-semibold">
      {(['en', 'hi'] as const).map((l) => (
        <button key={l} lang={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`min-h-9 min-w-9 rounded-full px-1.5 sm:min-w-10 sm:px-2.5 ${lang === l ? 'bg-white text-navy' : 'text-white hover:bg-white/10'}`}>{l === 'en' ? 'EN' : 'हिं'}</button>
      ))}
    </div>
  );
}

const useBookingTarget = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith('/epson')) return bookingPath('epson');
  if (pathname.startsWith('/hp')) return bookingPath('hp');
  return '/book-appointment';
};

function Header() {
  const { t } = useLang();
  const location = useLocation();
  const book = useBookingTarget();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.body.style.overflow = 'hidden';
    addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', key); };
  }, [open]);

  const links: [string, string][] = [['/', t.nav.home], ['/#products', t.nav.products], ['/#services', t.nav.services],
    ['/epson-service-center', t.nav.epson], ['/hp-service-center', t.nav.hp], ['/#about', t.nav.about], ['/#contact', t.nav.contact]];
  const item = (to: string, label: string, cls: string) => to.includes('#') || to === '/'
    ? <Link key={to} to={to} className={cls}>{label}</Link>
    : <NavLink key={to} to={to} className={({ isActive }) => `${cls} ${isActive ? 'underline decoration-glow decoration-2 underline-offset-8' : ''}`}>{label}</NavLink>;

  return (
    <header className="on-dark sticky top-0 z-40 bg-navy text-white">
      <div className="mx-auto flex h-18 max-w-[88rem] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
        <Link to="/" aria-label={business.name}><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-5 xl:flex">{links.map(([to, l]) => item(to, l, 'whitespace-nowrap text-[0.95rem] text-white/85 hover:text-white'))}</nav>
        <div className="flex items-center gap-1 sm:gap-3">
          <LangSwitch />
          <Link to={book} className="btn btn-primary hidden min-h-11 whitespace-nowrap px-5 sm:inline-flex">{t.nav.book}</Link>
          <button ref={toggle} className="grid size-11 place-items-center rounded-full hover:bg-white/10 xl:hidden" aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label="Main" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}
            className="absolute inset-x-0 top-full flex h-[calc(100dvh-4.5rem)] flex-col overflow-y-auto bg-navy px-5 pb-8 sm:px-8 xl:hidden">
            {links.map(([to, l]) => item(to, l, 'border-b border-white/12 py-3.5 text-xl font-medium'))}
            {item('/track-service', t.nav.track, 'py-3.5 text-xl font-medium')}
            <Link to={book} className="btn btn-primary mt-5">{t.nav.book}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function WhatsAppButton() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
  }, [open]);
  const first = pathname.startsWith('/epson') ? 'epson' : pathname.startsWith('/hp') ? 'hp' : /book|track/.test(pathname) ? 'appointment' : 'general';
  const keys = [first, ...Object.keys(t.wa.labels).filter((k) => k !== first)];
  return (
    <div ref={box} className="no-print fixed right-4 bottom-4 z-30 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div id="wa-menu" initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }} transition={{ duration: 0.16 }}
            className="w-72 origin-bottom-right rounded-3xl border border-line bg-white p-3 shadow-[0_20px_50px_-12px_rgb(10_22_48/.35)]">
            <p className="px-3 pt-1 pb-2 font-semibold">{t.wa.title}</p>
            {keys.map((k) => <a key={k} href={waLink(t.wa.messages[k])} target="_blank" rel="noreferrer" className="flex min-h-11 items-center rounded-xl px-3 hover:bg-mist">{t.wa.labels[k]}</a>)}
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="wa-menu" aria-label={t.wa.open}
        className="grid size-15 place-items-center rounded-full bg-[#0b7a3e] text-white shadow-[0_10px_28px_-6px_rgb(10_22_48/.5)] transition-colors hover:bg-[#096332]">{open ? <X size={26} /> : <MessageCircle size={28} />}</button>
    </div>
  );
}

function Footer() {
  const { t } = useLang();
  const pages: [string, string][] = [['/', t.nav.home], ['/epson-service-center', t.nav.epson], ['/hp-service-center', t.nav.hp], ['/book-appointment', t.nav.book], ['/track-service', t.nav.track]];
  const social = Object.entries(business.social).filter(([, u]) => u);
  return (
    <footer className="on-dark bg-navy text-white">
      <div className="wrap grid gap-10 border-t border-white/12 py-14 md:grid-cols-[1.6fr_1fr_1.2fr]">
        <div className="space-y-4"><Logo /><p className="max-w-[46ch] text-[0.95rem] text-white/75">{t.footer.trademarks}</p></div>
        <nav aria-label={t.footer.visit}>{pages.map(([to, l]) => <Link key={to} to={to} className="block py-1.5 text-white/85 hover:text-white hover:underline">{l}</Link>)}</nav>
        <div>
          <a href={`tel:${business.phone}`} className="flex items-center gap-2.5 py-1.5 text-white/85 hover:text-white"><Phone size={18} />{formatPhone(business.phone)}</a>
          {centres.epson.phone && <a href={`tel:${centres.epson.phone}`} className="flex items-center gap-2.5 py-1.5 text-white/85 hover:text-white"><Phone size={18} />{formatPhone(centres.epson.phone)} (Epson)</a>}
          {business.email && <a href={`mailto:${business.email}`} className="flex items-center gap-2.5 py-1.5 break-all text-white/85 hover:text-white"><Mail size={18} className="shrink-0" />{business.email}</a>}
          {social.map(([name, url]) => <a key={name} href={url!} target="_blank" rel="noreferrer" className="block py-1.5 capitalize text-white/85 hover:text-white">{name}</a>)}
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  return (
    <>
      <a href="#main" className="btn btn-primary fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">{t.skip}</a>
      {import.meta.env.MODE === 'mock' && <p role="region" aria-label="Preview notice" className="no-print bg-[#ffe08a] px-4 py-1.5 text-center text-sm font-medium text-[#3a2a00]">Preview with test data. Bookings and enquiries made here are not saved or sent to the shop.</p>}
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
