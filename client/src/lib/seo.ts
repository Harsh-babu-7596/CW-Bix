import { useEffect } from 'react';
import { business, centres, type CentreId } from '../config/business';
import { useLang, type Lang } from '../i18n';
import { en } from '../i18n/en';
import { hi } from '../i18n/hi';

/** Set VITE_SITE_URL when the permanent domain is known. Until then no canonical address is claimed. */
const site = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/+$/, '');
export const publicRoutes = ['/', '/epson-service-center', '/hp-service-center', '/book-appointment', '/track-service'];

const localBusiness = (id: CentreId) => {
  const c = centres[id];
  return {
    '@type': id === 'computer-world' ? 'ComputerStore' : 'LocalBusiness',
    name: id === 'computer-world' ? business.name : `${c.name.en}, ${business.name}`,
    ...(site && { url: site }),
    telephone: c.phone ?? business.phone,
    ...(business.email && { email: business.email }),
    ...(c.address && { address: { '@type': 'PostalAddress', streetAddress: c.address.en.split(', Bhind')[0], addressLocality: 'Bhind', addressRegion: 'Madhya Pradesh', postalCode: '477001', addressCountry: 'IN' } }),
    ...(c.geo && { geo: { '@type': 'GeoCoordinates', latitude: c.geo.lat, longitude: c.geo.lng } }),
    ...(c.mapsUrl && { hasMap: c.mapsUrl }),
    ...(id === 'computer-world' && { openingHours: 'Tu-Su 10:30-20:30' }),
  };
};

function structuredData(path: string) {
  const id: CentreId | null = path === '/' ? 'computer-world' : path.startsWith('/epson') ? 'epson' : path.startsWith('/hp') ? 'hp' : null;
  if (!id) return null;
  const provider = localBusiness(centres[id].address ? id : 'computer-world');
  const names = id === 'computer-world'
    ? ['Computer and laptop repair', 'Printer repair', 'Toner and cartridge refilling', 'Custom PC assembly', 'Networking']
    : en.brand[id].items.map((i) => `${centres[id].brand} ${i[0]}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [provider, ...names.map((serviceType) => ({
      '@type': 'Service', serviceType, areaServed: { '@type': 'City', name: 'Bhind' },
      provider: { '@type': 'LocalBusiness', name: provider.name, telephone: provider.telephone },
    }))],
  };
}

export function getSeo(path: string, lang: Lang) {
  const [title, description] = (lang === 'hi' ? hi : en).seo[path] ?? [business.name, ''];
  return { title, description, canonical: site ? site + (path === '/' ? '/' : path) : null, known: path in en.seo, ld: structuredData(path) };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** Head tags for the prerendered HTML, so search engines and link previews see them without JavaScript. */
export function headHtml(path: string) {
  const s = getSeo(path, 'en');
  const image = site && `${site}/og.png`;
  return [
    `<title>${esc(s.title)}</title>`,
    `<meta name="description" content="${esc(s.description)}">`,
    s.known ? '' : '<meta name="robots" content="noindex">',
    s.canonical && `<link rel="canonical" href="${s.canonical}">`,
    '<meta property="og:type" content="website">', `<meta property="og:site_name" content="${business.name}">`,
    `<meta property="og:title" content="${esc(s.title)}">`, `<meta property="og:description" content="${esc(s.description)}">`,
    s.canonical && `<meta property="og:url" content="${s.canonical}">`,
    image && `<meta property="og:image" content="${image}">`,
    s.ld && `<script type="application/ld+json" id="ld">${JSON.stringify(s.ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
}

function setMeta(sel: string, attr: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(sel);
  if (!el) {
    el = document.createElement('meta');
    const [, k, v] = sel.match(/\[(\w+)="(.+)"\]/)!;
    el.setAttribute(k, v);
    document.head.append(el);
  }
  el.setAttribute(attr, value);
}

/** Keeps the same tags right while moving between pages or languages. */
export function useSeo(path: string) {
  const { lang } = useLang();
  useEffect(() => {
    const s = getSeo(path, lang);
    document.title = s.known ? s.title : `404 | ${business.name}`;
    setMeta('meta[name="description"]', 'content', s.description);
    setMeta('meta[name="robots"]', 'content', s.known ? 'index,follow' : 'noindex');
    setMeta('meta[property="og:title"]', 'content', s.title);
    setMeta('meta[property="og:description"]', 'content', s.description);
    const link = document.head.querySelector('link[rel="canonical"]');
    if (link && s.canonical) link.setAttribute('href', s.canonical);
    document.getElementById('ld')?.remove();
    if (s.ld) {
      const el = Object.assign(document.createElement('script'), { type: 'application/ld+json', id: 'ld', textContent: JSON.stringify(s.ld) });
      document.head.append(el);
    }
  }, [path, lang]);
}
