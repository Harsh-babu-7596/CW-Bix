import crypto from 'node:crypto';
import { iso, one, query, transaction } from '../db.js';
import { HttpError } from '../lib/http.js';
import { hhmm } from '../lib/time.js';
import { availability, centreBySlug } from './availability.js';
import { getSettings } from './site.js';

// No 0/O, 1/I/L or U, so a reference read out over the phone is not misheard.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export function newReference(prefix = 'CW-') {
  const bytes = crypto.randomBytes(8);
  let s = prefix;
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length]; // 256 % 30 bias is negligible for a lookup key
  return s;
}

const SUMMARY = `SELECT a.reference, a.status, DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS date, s.slot_time AS time
  FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id`;
const summary = (r) => ({ reference: r.reference, status: r.status, date: r.date, time: hhmm(r.time) });

/**
 * Locks the row for one centre, date and time, then checks it still has room.
 * Every booking, reschedule and reactivation of the same slot goes through this lock one at a time,
 * so two customers can never both take the last place.
 */
export async function lockSlot(conn, centre, date, time, { admin = false, force = false, ignoreAppointmentId = 0 } = {}) {
  await conn.query('INSERT IGNORE INTO appointment_slots (center_id, slot_date, slot_time) VALUES (?, ?, ?)', [centre.id, date, `${time}:00`]);
  const [[slot]] = await conn.query('SELECT id FROM appointment_slots WHERE center_id = ? AND slot_date = ? AND slot_time = ? FOR UPDATE', [centre.id, date, `${time}:00`]);
  if (force) return slot.id;
  const day = await availability(conn, centre, date, { admin });
  const offered = day.slots.find((s) => s.time === time);
  if (!offered) throw new HttpError(409, 'slot_unavailable', 'That time is not offered on this day', { time: 'choose' });
  // Counted again under the lock: the availability figures above may predate a booking that just committed.
  const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM appointments WHERE slot_id = ? AND status <> 'cancelled' AND id <> ?", [slot.id, ignoreAppointmentId]);
  if (n >= centre.slot_capacity) throw new HttpError(409, 'slot_full', 'That time has just been booked. Please choose another.');
  if (!admin && !offered.available) throw new HttpError(409, 'slot_unavailable', 'That time can no longer be booked online', { time: 'choose' });
  return slot.id;
}

/**
 * Creates an appointment. Customers use it from the website; staff use it for phone bookings and walk-ins.
 * Returns the existing booking when the same requestKey arrives twice (a double tap or a retry after a timeout).
 */
export async function createAppointment(input, { source = 'web', adminId = null, force = false, status: forcedStatus } = {}) {
  const admin = source !== 'web';
  try {
    return await transaction(async (conn) => {
      if (input.requestKey) {
        const [[existing]] = await conn.query(`${SUMMARY} WHERE a.request_key = ?`, [input.requestKey]);
        if (existing) return { ...summary(existing), repeated: true };
      }
      const centre = await centreBySlug(conn, input.centre);
      const [[service]] = await conn.query(`SELECT s.id, GROUP_CONCAT(d.device_type) AS devices FROM services s
          JOIN service_center_services x ON x.service_id = s.id AND x.center_id = ?
          LEFT JOIN service_device_types d ON d.service_id = s.id
          WHERE s.slug = ? AND s.enabled = 1 GROUP BY s.id`, [centre.id, input.service]);
      if (!service) throw new HttpError(400, 'invalid', 'This service is not offered at that centre', { service: 'choose' });
      if (service.devices && !service.devices.split(',').includes(input.deviceType)) {
        throw new HttpError(400, 'invalid', 'This service is not offered for that device', { deviceType: 'choose' });
      }

      const slotId = await lockSlot(conn, centre, input.date, input.time, { admin, force });

      const [c] = await conn.query(`INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), email = COALESCE(VALUES(email), email)`, [input.name, input.phone, input.email ?? null]);
      const settings = await getSettings(conn);
      const status = forcedStatus ?? (settings.auto_confirm === '1' ? 'confirmed' : 'requested');

      let reference, appointmentId;
      for (let i = 0; !appointmentId; i++) {
        reference = newReference();
        try {
          const [r] = await conn.query('INSERT INTO appointments SET ?', [{
            reference, request_key: input.requestKey ?? null, customer_id: c.insertId, center_id: centre.id, service_id: service.id, slot_id: slotId,
            source, status, device_type: input.deviceType, brand: input.brand, model: input.model ?? null, serial_number: input.serialNumber ?? null,
            problem: input.problem, warranty: input.warranty, customer_notes: input.notes ?? null,
            consent_at: input.consent ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null,
          }]);
          appointmentId = r.insertId;
        } catch (err) {
          // A reference collision is astronomically rare; a request_key collision is a concurrent duplicate, handled below.
          if (err.code !== 'ER_DUP_ENTRY' || !String(err.sqlMessage).includes('reference') || i > 4) throw err;
        }
      }
      await conn.query('INSERT INTO appointment_status_history (appointment_id, status, admin_id) VALUES (?, ?, ?)', [appointmentId, status, adminId]);
      await conn.query('INSERT INTO repair_jobs (appointment_id, received_at) VALUES (?, ?)', [appointmentId, status === 'received' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null]);
      return { id: appointmentId, reference, status, date: input.date, time: input.time };
    });
  } catch (err) {
    // The same requestKey sent twice at the same moment: the second insert fails, so answer with the first booking.
    if (err.code === 'ER_DUP_ENTRY' && input.requestKey && String(err.sqlMessage).includes('request_key')) {
      const existing = await one(`${SUMMARY} WHERE a.request_key = ?`, [input.requestKey]);
      if (existing) return { ...summary(existing), repeated: true };
    }
    throw err;
  }
}

export function samePhone(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Public tracking. Needs both the reference and the mobile number; internal notes are never selected here. */
export async function track(reference, phone) {
  const a = await one(`SELECT a.id, a.reference, a.status, a.device_type, a.brand, c.phone, sc.slug AS centre, sv.slug AS service,
      DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS date, s.slot_time AS time, j.estimated_cost
    FROM appointments a JOIN customers c ON c.id = a.customer_id JOIN service_centers sc ON sc.id = a.center_id
    JOIN services sv ON sv.id = a.service_id JOIN appointment_slots s ON s.id = a.slot_id
    LEFT JOIN repair_jobs j ON j.appointment_id = a.id WHERE a.reference = ?`, [reference]);
  // Same answer for an unknown reference and a wrong number, so neither can be probed separately.
  if (!a || !samePhone(a.phone, phone)) throw new HttpError(404, 'not_found', 'No booking matches that reference and mobile number');
  const updates = await query('SELECT status, public_note, created_at FROM appointment_status_history WHERE appointment_id = ? ORDER BY id', [a.id]);
  return {
    reference: a.reference, status: a.status, centre: a.centre, date: a.date, time: hhmm(a.time),
    deviceType: a.device_type, brand: a.brand, service: a.service, estimatedCost: a.estimated_cost,
    updates: updates.map((u) => ({ status: u.status, note: u.public_note, at: iso(u.created_at) })),
  };
}
