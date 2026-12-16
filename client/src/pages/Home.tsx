import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, CalendarCheck, Cpu, Headphones, Keyboard, Laptop, MapPin, MemoryStick, Monitor, MonitorSmartphone, PcCase, Printer, Router, ShieldCheck, Store, Droplets, Wrench, type LucideIcon } from 'lucide-react';
import { bookingPath, waLink } from '../config/business';
import { productCategories, serviceBySlug } from '../config/services';
import { useLang } from '../i18n';
import { HeroVisual } from '../components/HeroVisual';
import { Circuit, PrinterArt, ServiceArt } from '../components/Art';
import { EnquiryForm, Location, Reveal, Tilt } from '../components/ui';

function Hero() {
  const { t } = useLang();
  return (
    <section className="on-dark relative isolate overflow-hidden bg-navy text-white">
      <Circuit className="absolute inset-0 -z-10 size-full [mask-image:linear-gradient(to_bottom,transparent_45%,#000_65%)] lg:[mask-image:linear-gradient(to_right,transparent_42%,#000_60%)]" />
      <div className="wrap grid min-h-[min(46rem,calc(100svh-4.5rem))] items-center gap-4 pt-12 pb-8 lg:grid-cols-[1fr_1.15fr] lg:py-6">
        <div>
          <h1>{t.hero.title}</h1>
          <p className="mt-6 max-w-[34ch] text-xl leading-relaxed text-white/85">{t.hero.text}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/book-appointment" className="btn btn-primary">{t.hero.primary}</Link>
            <a href="#services" className="btn btn-line-dark">{t.hero.secondary}</a>
          </div>
          <p className="mt-9 flex flex-wrap gap-x-7 gap-y-1 text-white/85">
            <Link to="/epson-service-center" className="inline-flex min-h-11 items-center gap-2 hover:text-white hover:underline"><Printer size={19} className="text-glow" />{t.hero.epson}</Link>
            <Link to="/hp-service-center" className="inline-flex min-h-11 items-center gap-2 hover:text-white hover:underline"><Printer size={19} className="text-glow" />{t.hero.hp}</Link>
          </p>
        </div>
        <HeroVisual className="h-80 sm:h-[26rem] lg:-mr-16 lg:h-[38rem]" />
      </div>
    </section>
  );
}

// Width on a 12-column grid, colours, and whether the picture sits beside the text.
const cards: [slug: string, span: string, tone: string, wide: boolean][] = [
  ['computer-repair', 'lg:col-span-7', 'bg-[#dbe7ff]', true],
  ['printer-repair', 'lg:col-span-5', 'bg-electric text-white on-dark', false],
  ['toner-refill', 'lg:col-span-4', 'bg-mist', false],
  ['hardware-upgrade', 'lg:col-span-4', 'bg-mist', false],
  ['custom-pc', 'lg:col-span-4', 'bg-graphite text-white on-dark', false],
  ['software-support', 'lg:col-span-5', 'bg-mist', false],
  ['networking', 'lg:col-span-7', 'bg-[#dbe7ff]', true],
  ['computer-sales', 'lg:col-span-12', 'bg-navy-2 text-white on-dark', true],
];

function Services() {
  const { t, tr } = useLang();
  return (
    <section id="services" className="band">
      <div className="wrap">
        <h2 className="max-w-[20ch]">{t.services.title}</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {cards.map(([slug, span, tone, wide]) => {
            const name = tr(serviceBySlug(slug)!.name), dark = tone.includes('on-dark');
            return (
              <Tilt key={slug} className={`${span} ${tone} ${wide ? 'sm:col-span-2' : ''} rounded-panel`}>
                <article className={`flex h-full flex-col gap-6 p-7 ${wide ? 'sm:flex-row-reverse sm:items-center sm:gap-10 sm:p-9' : ''}`}>
                  <ServiceArt slug={slug} className={wide ? 'h-32 shrink-0 sm:h-48 sm:w-[42%]' : 'h-32 w-full sm:h-40'} />
                  <div className="flex flex-1 flex-col">
                    <h3 className="text-2xl">{name}</h3>
                    <p className={`mt-2.5 max-w-[46ch] ${dark ? 'text-white' : 'text-muted'}`}>{t.services.items[slug]}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-6">
                      <Link to={bookingPath('computer-world', slug)} aria-label={`${t.services.book}: ${name}`} className={`btn min-h-11 ${dark ? 'btn-light' : 'btn-primary'}`}>{t.services.book}</Link>
                      <a href={waLink(`${t.wa.service} ${name}`)} target="_blank" rel="noreferrer" aria-label={`${t.services.ask}: ${name}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t.services.ask}</a>
                    </div>
                  </div>
                </article>
              </Tilt>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const productIcons: LucideIcon[] = [Laptop, PcCase, Printer, Monitor, Keyboard, MemoryStick, Router, Droplets, Headphones];

function Products({ onEnquire }: { onEnquire: (product: string) => void }) {
  const { t, tr } = useLang();
  const [at, setAt] = useState(0);
  const item = productCategories[at], Icon = productIcons[at];
  return (
    <section id="products" className="band bg-mist">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h2>{t.products.title}</h2>
          <p className="mt-4 max-w-[46ch] text-muted">{t.products.text}</p>
          <div className="mt-8 flex flex-wrap gap-2 lg:block">
            {productCategories.map((p, i) => (
              <button key={p.slug} aria-pressed={i === at} aria-controls="product-panel" onClick={() => setAt(i)}
                className={`min-h-11 rounded-full px-4 text-left transition-colors lg:flex lg:w-full lg:items-center lg:justify-between lg:rounded-none lg:border-b lg:border-line lg:px-0 lg:py-2.5 lg:text-xl lg:font-medium ${i === at ? 'bg-navy text-white lg:bg-transparent lg:text-electric' : 'bg-white lg:bg-transparent lg:hover:text-electric'}`}>
                {tr(p.name)}<ArrowRight size={20} className={`hidden lg:block ${i === at ? '' : 'invisible'}`} />
              </button>
            ))}
          </div>
        </div>
        <div id="product-panel" aria-live="polite" className="on-dark relative isolate flex min-h-104 flex-col justify-end overflow-hidden rounded-panel bg-navy p-7 text-white sm:p-10">
          <Circuit className="absolute inset-0 -z-10 size-full [mask-image:linear-gradient(#000_40%,transparent_58%)]" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={item.slug} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
              <Icon className="mx-auto mb-10 size-44 text-glow sm:size-56" strokeWidth={0.9} aria-hidden />
              <h3 className="text-3xl">{tr(item.name)}</h3>
              <p className="mt-2 text-lg text-white/85">{tr(item.note)}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a className="btn btn-light" href={waLink(`${t.products.msg} ${tr(item.name)}`)} target="_blank" rel="noreferrer">{t.products.ask}</a>
                <a className="btn btn-line-dark" href="#contact" onClick={() => onEnquire(`${t.products.msg} ${tr(item.name)}. `)}>{t.products.write}</a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Centres() {
  const { t } = useLang();
  return (
    <section className="on-dark grid text-white lg:grid-cols-2">
      <div className="relative isolate overflow-hidden bg-epson">
        {/* Four ink colours, like the tanks of a colour printer */}
        <div className="absolute inset-x-0 bottom-0 -z-10 flex h-2.5">{['#16a5dc', '#e0318c', '#f7cf24', '#10192b'].map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</div>
        <div className="mx-auto flex h-full max-w-[40rem] flex-col px-5 py-18 sm:px-12 md:py-24">
          <Reveal><PrinterArt className="mb-8 h-64 w-full" /></Reveal>
          <h2 className="text-[clamp(1.85rem,3vw,2.6rem)]">{t.centres.epsonTitle}</h2>
          <p className="mt-4 mb-8 max-w-[42ch] text-lg text-white/90">{t.centres.epsonText}</p>
          <Link to="/epson-service-center" className="btn btn-light mt-auto self-start">{t.centres.epsonCta}</Link>
        </div>
      </div>
      <div className="relative isolate overflow-hidden bg-graphite">
        <div className="absolute inset-y-0 right-0 -z-10 w-3/5 bg-graphite-2 [clip-path:polygon(45%_0,100%_0,100%_100%,0_100%)]" />
        <div className="mx-auto flex h-full max-w-[40rem] flex-col px-5 py-18 sm:px-12 md:py-24">
          <Reveal delay={0.1}><PrinterArt kind="laser" className="mb-8 h-64 w-full" /></Reveal>
          <h2 className="text-[clamp(1.85rem,3vw,2.6rem)]">{t.centres.hpTitle}</h2>
          <p className="mt-4 mb-8 max-w-[42ch] text-lg text-white/90">{t.centres.hpText}</p>
          <Link to="/hp-service-center" className="btn btn-primary mt-auto self-start">{t.centres.hpCta}</Link>
        </div>
      </div>
    </section>
  );
}

const aboutIcons: LucideIcon[] = [MapPin, MonitorSmartphone, ShieldCheck, Cpu, CalendarCheck, Store];

function About() {
  const { t } = useLang();
  return (
    <section id="about" className="band">
      <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2>{t.about.title}</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-muted">{t.about.text}</p>
        </div>
        <ul className="grid gap-x-12 sm:grid-cols-2">
          {t.about.points.map(([title, text], i) => {
            const Icon = aboutIcons[i];
            return <li key={title} className="border-t border-line py-7"><Icon size={30} strokeWidth={1.5} className="text-electric" aria-hidden /><h3 className="mt-4">{title}</h3><p className="mt-1.5 text-muted">{text}</p></li>;
          })}
        </ul>
      </div>
    </section>
  );
}

function Process() {
  const { t } = useLang();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 55%'] });
  const grow = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <section className="band bg-mist">
      <div className="wrap">
        <h2>{t.process.title}</h2>
        <ol ref={ref} className="relative mt-14 grid gap-9 pl-14 lg:grid-cols-6 lg:gap-6 lg:pt-16 lg:pl-0">
          <li aria-hidden className="absolute top-2 bottom-2 left-[1.2rem] w-0.5 bg-line lg:inset-x-0 lg:top-5 lg:bottom-auto lg:left-0 lg:h-0.5 lg:w-full">
            <motion.i className="block size-full origin-top bg-electric lg:hidden" style={{ scaleY: grow }} />
            <motion.i className="hidden size-full origin-left bg-electric lg:block" style={{ scaleX: grow }} />
          </li>
          {t.process.steps.map(([title, text], i) => (
            <li key={title} className="relative">
              <span className="absolute -left-14 grid size-10 place-items-center rounded-full bg-navy font-semibold text-white lg:-top-16 lg:left-0">{i + 1}</span>
              <h3>{title}</h3><p className="mt-1.5 text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <Link to="/book-appointment" className="btn btn-primary mt-12"><Wrench size={18} />{t.nav.book}</Link>
      </div>
    </section>
  );
}

function Contact({ enquiry }: { enquiry: string }) {
  const { t } = useLang();
  return (
    <section id="contact" className="on-dark bg-navy py-18 text-white md:py-28">
      <div className="wrap">
        <h2>{t.contact.title}</h2>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div className="divide-y divide-white/15 [&>*]:py-8 [&>*:first-child]:pt-0">
            <Location id="computer-world" /><Location id="epson" /><Location id="hp" />
          </div>
          <div className="self-start rounded-panel bg-white p-6 text-ink sm:p-9"><EnquiryForm key={enquiry} topic={enquiry ? 'product' : 'general'} message={enquiry} /></div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [enquiry, setEnquiry] = useState('');
  return <><Hero /><Services /><Products onEnquire={setEnquiry} /><Centres /><About /><Process /><Contact enquiry={enquiry} /></>;
}
