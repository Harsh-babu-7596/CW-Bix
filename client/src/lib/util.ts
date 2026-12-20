import { z } from 'zod';
import type { Lang } from '../i18n';

const TZ = 'Asia/Kolkata';
/** YYYY-MM-DD in the shop's timezone, wherever the visitor is. */
export const todayIST = (plusDays = 0) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(Date.now() + plusDays * 864e5));

const locale = (l: Lang) => (l === 'hi' ? 'hi-IN' : 'en-IN');
export const formatDate = (d: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
export const formatDateTime = (iso: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(iso));
export const formatTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** ₹1,499 or ₹1,499.50 */
export const formatMoney = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** Accepts 98765 43210, +91 98765-43210 or 098765 43210 and returns the 10 digits. */
export const cleanPhone = (v: string) => v.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '');

// Messages are keys into t.errors, so they follow the chosen language.
export const phoneField = z.string().transform(cleanPhone).pipe(z.string().regex(/^[6-9]\d{9}$/, 'mobile'));
export const nameField = z.string().trim().min(2, 'name').max(100);
export const emailField = z.union([z.literal(''), z.email('email').max(150)]);

/** crypto.randomUUID is missing on plain http over Wi-Fi, so build the same thing by hand there. */
export function newRequestKey() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
