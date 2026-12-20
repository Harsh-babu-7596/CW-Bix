import { MAX_PER_ITEM } from '../constants.js';
import { pool, query } from '../db.js';
import { hhmm } from '../lib/time.js';

export async function getSettings(db) {
  const rows = (await db.query('SELECT setting_key, setting_value FROM business_settings'))[0];
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value ?? '']));
}
export const setting = (s, key, fallback) => (s[key] === undefined || s[key] === '' ? fallback : s[key]);

export async function hoursFor(db, centreIds) {
  if (!centreIds.length) return {};
  const rows = (await db.query('SELECT center_id, weekday, opens, closes, is_closed FROM business_hours WHERE center_id IN (?) ORDER BY weekday', [centreIds]))[0];
  const out = {};
  for (const r of rows) (out[r.center_id] ??= []).push({ weekday: r.weekday, opens: hhmm(r.opens), closes: hhmm(r.closes), closed: Boolean(r.is_closed) });
  return out;
}

/** Everything the public pages need, in one request. Only enabled items are included. */
export async function publicSite() {
  const s = await getSettings(pool);
  const centres = await query('SELECT * FROM service_centers WHERE enabled = 1 ORDER BY id');
  const hours = await hoursFor(pool, centres.map((c) => c.id));
  const services = await query(`SELECT s.id, s.slug, s.name_en, s.name_hi, s.featured,
      GROUP_CONCAT(DISTINCT c.slug) AS centres, GROUP_CONCAT(DISTINCT d.device_type) AS devices
    FROM services s
    JOIN service_center_services x ON x.service_id = s.id JOIN service_centers c ON c.id = x.center_id AND c.enabled = 1
    LEFT JOIN service_device_types d ON d.service_id = s.id
    WHERE s.enabled = 1 GROUP BY s.id ORDER BY s.sort_order, s.id`);
  const categories = await query('SELECT id, slug, name_en, name_hi FROM product_categories ORDER BY sort_order, id');
  const products = await query(`SELECT p.id, c.slug AS category, p.name, p.brand, p.description_en, p.description_hi, p.image_url, p.price, p.stock
    FROM products p JOIN product_categories c ON c.id = p.category_id WHERE p.enabled = 1 ORDER BY p.sort_order, p.id`);
  return {
    business: {
      name: setting(s, 'business_name', 'Computer World'), phone: s.phone || null, whatsapp: s.whatsapp || null, email: s.email || null,
      social: { facebook: s.facebook_url || null, instagram: s.instagram_url || null, youtube: s.youtube_url || null },
      bookingWindowDays: Number(setting(s, 'booking_window_days', 30)),
    },
    centres: centres.map((c) => ({
      id: c.slug, name: { en: c.name_en, hi: c.name_hi }, brand: c.brand,
      address: c.address_en ? { en: c.address_en, hi: c.address_hi || c.address_en } : null,
      phone: c.phone, mapsUrl: c.maps_url, geo: c.latitude != null ? { lat: Number(c.latitude), lng: Number(c.longitude) } : null,
      // Hours the owner has not confirmed are not shown to customers, though booking still uses them.
      hours: c.hours_confirmed ? hours[c.id] ?? [] : null,
      authorization: c.authorization_note,
    })),
    services: services.map((x) => ({ slug: x.slug, name: { en: x.name_en, hi: x.name_hi }, featured: Boolean(x.featured), centres: x.centres.split(','), devices: x.devices ? x.devices.split(',') : [] })),
    categories: categories.map((c) => ({ slug: c.slug, name: { en: c.name_en, hi: c.name_hi } })),
    products: products.map((p) => ({ id: p.id, category: p.category, name: p.name, brand: p.brand, description: p.description_en ? { en: p.description_en, hi: p.description_hi || p.description_en } : null, image: p.image_url, price: p.price,
      // How many can go in one order: 0 means it cannot be bought online. The exact stock stays private.
      canOrder: p.price > 0 ? Math.min(p.stock, MAX_PER_ITEM) : 0 })),
  };
}
