import { describe, expect, test } from 'vitest';
import { en } from '../src/i18n/en';
import { hi } from '../src/i18n/hi';
import { bookingPath, business, centreIds, centres, formatPhone, waLink } from '../src/config/business';
import { devicesFor, serviceBySlug, services, servicesFor } from '../src/config/services';
import { getSeo, headHtml, publicRoutes } from '../src/lib/seo';

/** Every leaf path of a nested object, e.g. "booking.devices.laptop". */
function leaves(o: unknown, prefix = ''): [string, unknown][] {
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
  return [[prefix, o]];
}

describe('Hindi and English text', () => {
  const e = new Map(leaves(en)), h = new Map(leaves(hi));
  test('have exactly the same keys', () => {
    expect([...h.keys()].sort()).toEqual([...e.keys()].sort());
  });
  test('have no empty strings', () => {
    for (const [k, v] of [...e, ...h]) if (typeof v === 'string') expect(v.trim(), k).not.toBe('');
  });
  test('Hindi text is actually in Hindi (not left in English by mistake)', () => {
    const untranslated = [...h].filter(([k, v]) => typeof v === 'string' && v.length > 25 && v === e.get(k)).map(([k]) => k);
    expect(untranslated).toEqual([]);
  });
});

describe('search engine tags', () => {
  test.each(publicRoutes)('%s has a title and description in both languages', (route) => {
    for (const lang of ['en', 'hi'] as const) {
      const s = getSeo(route, lang);
      expect(s.known).toBe(true);
      expect(s.title.length).toBeGreaterThan(10);
      expect(s.title.length).toBeLessThanOrEqual(70);
      expect(s.description.length).toBeGreaterThan(50);
      expect(s.description.length).toBeLessThanOrEqual(170);
    }
  });
  test('titles are different on every page', () => {
    expect(new Set(publicRoutes.map((r) => getSeo(r, 'en').title)).size).toBe(publicRoutes.length);
  });
  test.each(publicRoutes)('%s head HTML has valid structured data and no canonical without a domain', (route) => {
    const html = headHtml(route);
    expect(html).toContain('<title>');
    expect(html).not.toContain('rel="canonical"');
    const ld = html.match(/<script type="application\/ld\+json" id="ld">(.*)<\/script>/)?.[1];
    if (ld) expect(() => JSON.parse(ld)).not.toThrow();
  });
  test('unknown pages are not indexed', () => {
    expect(headHtml('/nope')).toContain('noindex');
  });
  test('the HP page does not claim to be an official HP site', () => {
    const text = JSON.stringify([en.brand.hp, hi.brand.hp, getSeo('/hp-service-center', 'en')]).toLowerCase();
    expect(text).not.toMatch(/official hp|hp official|authorised by hp|hp authorised/);
  });
});

describe('business facts', () => {
  test('phone and WhatsApp numbers are well formed', () => {
    expect(business.phone).toMatch(/^\+91[6-9]\d{9}$/);
    expect(business.whatsapp).toMatch(/^91[6-9]\d{9}$/);
    expect(formatPhone('+919907070513')).toBe('+91 99070 70513');
  });
  test('WhatsApp links are encoded', () => {
    expect(waLink('Hello & bye?')).toBe(`https://wa.me/${business.whatsapp}?text=Hello%20%26%20bye%3F`);
  });
  test('unknown details stay empty instead of being made up', () => {
    expect(centres.hp.phone).toBeNull();
    expect(centres.hp.address).toBeNull();
  });
  test('maps links are https', () => {
    for (const id of centreIds) if (centres[id].mapsUrl) expect(centres[id].mapsUrl).toMatch(/^https:\/\//);
  });
});

describe('booking catalogue', () => {
  test('service slugs are unique', () => {
    expect(new Set(services.map((s) => s.slug)).size).toBe(services.length);
  });
  test.each(centreIds)('every service at %s can be booked with a device that centre accepts', (c) => {
    const devices = devicesFor(c);
    for (const s of servicesFor(c)) expect(s.devices.some((d) => devices.includes(d)), s.slug).toBe(true);
  });
  test('booking links point at real services', () => {
    expect(bookingPath('epson', 'print-quality')).toBe('/book-appointment?centre=epson&service=print-quality');
    expect(serviceBySlug('print-quality')).toBeDefined();
    expect(serviceBySlug('nope')).toBeUndefined();
  });
});
