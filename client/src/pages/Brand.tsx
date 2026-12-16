import { Link } from 'react-router-dom';
import { ArrowRight, Phone, ShieldQuestion } from 'lucide-react';
import { bookingPath, business, centres, formatPhone, waLink } from '../config/business';
import { epsonPrinters } from '../config/services';
import { useLang } from '../i18n';
import { useLiveSite } from '../lib/live';
import { PrinterArt } from '../components/Art';
import { Location, Reveal } from '../components/ui';

const inks = ['#16a5dc', '#e0318c', '#f7cf24', '#10192b'];

/** Epson and HP share their content structure but not their look. */
export default function Brand({ id }: { id: 'epson' | 'hp' }) {
  const { t, tr } = useLang();
  const c = centres[id], b = t.brand[id], epson = id === 'epson';
  const phone = c.phone ?? business.phone;
  // Printers come from the admin's product list once the backend answers; the built-in list is the fallback.
  const live = useLiveSite();
  const printers = live
    ? live.products.filter((p) => p.category === 'printers' && p.brand === 'Epson').map((p) => ({ key: String(p.id), name: p.name, img: p.image, does: p.description ? tr(p.description) : '', price: p.price }))
    : epsonPrinters.map((p) => ({ key: p.model, name: `Epson ${p.model}`, img: `/images/products/${p.img}.webp`, does: p.does, price: null as number | null }));

  const heroText = (
    <div>
      <p className={`text-lg ${epson ? 'text-white/90' : 'text-muted'}`}>{t.brand.operated}</p>
      <h1 className="mt-3 text-[clamp(2.3rem,4.8vw,4rem)]">{b.title}</h1>
      <p className={`mt-6 max-w-[42ch] text-xl ${epson ? 'text-white/90' : 'text-muted'}`}>{b.text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to={bookingPath(id)} className={`btn ${epson ? 'btn-light' : 'btn-primary'}`}>{b.cta}</Link>
        <a href={`tel:${phone}`} className={`btn ${epson ? 'btn-line-dark' : 'btn-line'}`}><Phone size={18} />{formatPhone(phone)}</a>
      </div>
      {c.authorization && <p className="mt-8 max-w-[46ch] text-[0.95rem] text-white/85">{tr(c.authorization)}.</p>}
    </div>
  );

  return (
    <>
      {epson ? (
        <section className="on-dark relative isolate overflow-hidden bg-epson text-white">
          <div className="wrap grid min-h-[min(42rem,calc(100svh-4.5rem))] items-center gap-8 py-14 lg:grid-cols-2">
            {heroText}
            <PrinterArt className="h-72 w-full sm:h-96 lg:h-[28rem]" />
          </div>
          <div className="flex h-3" aria-hidden>{inks.map((i) => <i key={i} className="flex-1" style={{ background: i }} />)}</div>
        </section>
      ) : (
        <section className="relative isolate overflow-hidden bg-white">
          <div className="absolute inset-0 -z-10 bg-graphite max-lg:top-1/2 max-lg:[clip-path:polygon(0_22%,100%_0,100%_100%,0_100%)] lg:left-1/2 lg:[clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]" />
          <div className="wrap grid min-h-[min(42rem,calc(100svh-4.5rem))] items-center gap-12 py-14 lg:grid-cols-2">
            {heroText}
            <PrinterArt kind="laser" className="h-80 w-full sm:h-96 lg:h-[28rem]" />
          </div>
        </section>
      )}

      <section className="band">
        <div className="wrap">
          <h2>{t.brand.servicesTitle}</h2>
          {epson ? (
            <div className="mt-10 grid gap-x-14 md:grid-cols-2">
              {b.items.map(([title, text, slug]) => (
                <Link key={slug} to={bookingPath(id, slug)} className="group flex items-center justify-between gap-6 border-t border-line py-6">
                  <span><span className="block text-xl font-semibold group-hover:text-epson">{title}</span><span className="mt-1 block text-muted">{text}</span></span>
                  <ArrowRight className="shrink-0 text-epson transition-transform group-hover:translate-x-1.5" aria-label={t.services.book} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {b.items.map(([title, text, slug]) => (
                <Link key={slug} to={bookingPath(id, slug)} className="group flex min-h-52 flex-col bg-white p-7 transition-colors hover:bg-graphite hover:text-white">
                  <span className="text-xl font-semibold">{title}</span><span className="mt-2 text-muted group-hover:text-white/85">{text}</span>
                  <ArrowRight className="mt-auto text-electric group-hover:text-glow" aria-label={t.services.book} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {epson && (
        <section className="band bg-mist">
          <div className="wrap">
            <h2>{t.brand.printersTitle}</h2>
            <p className="mt-3 text-muted">{t.brand.printersText}</p>
            <ul className="mt-9 flex snap-x gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
              {printers.map((p) => (
                <li key={p.key} className="w-60 shrink-0 snap-start rounded-3xl bg-white p-5 lg:w-auto">
                  {p.img ? <img src={p.img} alt={p.name} width="250" height="250" loading="lazy" className="mx-auto aspect-square w-full max-w-48 object-contain" /> : <div className="mx-auto aspect-square w-full max-w-48 rounded-2xl bg-mist" />}
                  <h3 className="mt-3 text-lg">{p.name.replace(/^Epson /, '')}</h3><p className="mt-1 text-[0.95rem] text-muted">{p.does}</p>
                  {p.price !== null && <p className="mt-1 font-semibold">₹{p.price.toLocaleString('en-IN')}</p>}
                  <a href={waLink(`${t.products.msg} ${p.name}`)} target="_blank" rel="noreferrer" aria-label={`${t.products.ask}: ${p.name}`} className="link mt-2 inline-flex min-h-11 items-center">{t.products.ask}</a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.95rem] text-muted">{t.brand.photoCredit}</p>
          </div>
        </section>
      )}

      <section className={`band ${epson ? '' : 'bg-mist'}`}>
        <div className="wrap grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <div>
            <h2>{t.brand.faqTitle}</h2>
            <div className="mt-8">
              {b.faq.map(([q, a]) => (
                <details key={q} className="group border-t border-line py-1 last:border-b">
                  <summary className="flex min-h-14 list-none items-center justify-between gap-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-2xl font-normal text-electric transition-transform group-open:rotate-45">+</span></summary>
                  <p className="max-w-[62ch] pb-5 text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <Reveal className={`self-start rounded-panel p-8 ${epson ? 'bg-[#dbe7ff]' : 'bg-white'}`}>
            <ShieldQuestion size={38} strokeWidth={1.5} className="text-electric" aria-hidden />
            <h3 className="mt-4 text-2xl">{t.brand.warrantyTitle}</h3><p className="mt-3">{b.warranty}</p>
            <Link to={bookingPath(id, 'warranty-enquiry')} className="link mt-4 inline-flex min-h-11 items-center">{t.nav.book}</Link>
          </Reveal>
        </div>
      </section>

      <section className={`on-dark py-18 text-white md:py-24 ${epson ? 'bg-epson' : 'bg-graphite'}`}>
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div><h2>{t.brand.contactTitle}</h2><Location id={id} className="mt-8" /></div>
          <div className="flex flex-col items-start justify-end gap-6">
            <Link to={bookingPath(id)} className={`btn ${epson ? 'btn-light' : 'btn-primary'}`}>{b.cta}</Link>
            <p className="max-w-[52ch] text-[0.95rem] text-white/85">{t.brand.independence} {c.brand}.</p>
          </div>
        </div>
      </section>
    </>
  );
}
