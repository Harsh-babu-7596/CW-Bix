import { HttpError } from '../lib/http.js';
import { addDays, fromMinutes, hhmm, minutesUntil, nowIST, toMinutes, weekday } from '../lib/time.js';
import { getSettings, setting } from './site.js';

const q = async (db, sql, params) => (await db.query(sql, params))[0];

export async function centreBySlug(db, slug, { lock = false } = {}) {
  const [c] = await q(db, `SELECT * FROM service_centers WHERE slug = ? AND enabled = 1${lock ? ' FOR UPDATE' : ''}`, [slug]);
  if (!c) throw new HttpError(400, 'invalid', 'Unknown or disabled service centre', { centre: 'choose' });
  return c;
}

/**
 * Slots for one centre and day, from that centre's hours, blocked dates and current bookings.
 * `db` is the pool or a transaction connection, so booking can reuse it under a lock.
 * Staff (`admin`) see every slot, including past ones and days outside the booking window.
 */
export async function availability(db, centre, date, { admin = false } = {}) {
  const s = await getSettings(db);
  const today = nowIST().date;
  const window = Number(setting(s, 'booking_window_days', 30));
  const notice = Number(setting(s, 'min_notice_minutes', 60));
  const closed = (reason) => ({ date, closed: true, reason, slots: [] });

  if (!admin && (date < today || date > addDays(today, window))) return closed('out_of_range');
  const [blocked] = await q(db, 'SELECT reason FROM blocked_dates WHERE blocked_on = ? AND (center_id IS NULL OR center_id = ?) LIMIT 1', [date, centre.id]);
  if (blocked) return closed('holiday');
  const [hours] = await q(db, 'SELECT opens, closes, is_closed FROM business_hours WHERE center_id = ? AND weekday = ?', [centre.id, weekday(date)]);
  if (!hours || hours.is_closed || !hours.opens || !hours.closes) return closed('closed');

  const counts = new Map((await q(db, `SELECT s.slot_time, COUNT(a.id) AS n FROM appointment_slots s
      JOIN appointments a ON a.slot_id = s.id AND a.status <> 'cancelled'
      WHERE s.center_id = ? AND s.slot_date = ? GROUP BY s.slot_time`, [centre.id, date])).map((r) => [hhmm(r.slot_time), r.n]));

  const slots = [];
  const step = centre.slot_minutes, last = toMinutes(hhmm(hours.closes)) - step;
  for (let m = toMinutes(hhmm(hours.opens)); m <= last; m += step) {
    const time = fromMinutes(m), booked = counts.get(time) ?? 0;
    const soonEnough = minutesUntil(date, time) >= notice;
    slots.push({ time, available: booked < centre.slot_capacity && soonEnough, ...(admin && { booked, capacity: centre.slot_capacity, past: minutesUntil(date, time) < 0 }) });
  }
  return { date, closed: false, slots };
}
