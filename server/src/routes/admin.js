import express, { Router } from 'express';
import { z } from 'zod';
import { changePassword, login, loginLimits, logout, requireAdmin, session } from '../auth.js';
import { DEVICE_TYPES, ENQUIRY_STATUSES, ENQUIRY_TOPICS, ORDER_STATUSES, STATUSES, WARRANTY } from '../constants.js';
import { iso, one, pool, query, transaction } from '../db.js';
import { dateStr, HttpError, id, ok, optionalText, phone, timeStr, validate } from '../lib/http.js';
import { csvCell } from '../lib/csv.js';
import { hhmm, nowIST } from '../lib/time.js';
import { availability, centreBySlug } from '../services/availability.js';
import { createAppointment, lockSlot } from '../services/booking.js';
import { health } from '../services/health.js';
import { listOrders, setOrderStatus } from '../services/orders.js';
import { savePhoto } from '../services/photos.js';
import { getSettings } from '../services/site.js';

const text = (min, max) => z.string().trim().min(min).max(max);
const money = z.union([z.null(), z.coerce.number().min(0).max(10_000_000)]);
const bool = z.union([z.boolean(), z.literal(0), z.literal(1)]).transform((v) => (v ? 1 : 0));
const utcNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const ACTIVE = ['received', 'diagnosing', 'awaiting_approval', 'awaiting_parts', 'repairing'];

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.union([z.enum(STATUSES), z.literal('active'), z.literal('open')]).optional(),
  centre: z.string().max(40).optional(),
  from: dateStr.optional(),
  to: dateStr.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

/** Builds the WHERE clause shared by the list and the CSV export. */
function appointmentFilter(f) {
  const where = [], params = [];
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push('(a.reference LIKE ? OR c.name LIKE ? OR c.phone LIKE ? OR a.brand LIKE ? OR a.model LIKE ? OR a.serial_number LIKE ?)');
    params.push(like, like, like, like, like, like);
  }
  if (f.status === 'active') { where.push('a.status IN (?)'); params.push(ACTIVE); }
  else if (f.status === 'open') { where.push("a.status NOT IN ('completed', 'cancelled')"); }
  else if (f.status) { where.push('a.status = ?'); params.push(f.status); }
  if (f.centre) { where.push('sc.slug = ?'); params.push(f.centre); }
  if (f.from) { where.push('s.slot_date >= ?'); params.push(f.from); }
  if (f.to) { where.push('s.slot_date <= ?'); params.push(f.to); }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

const LIST_SQL = `SELECT a.id, a.reference, a.status, a.source, a.device_type, a.brand, a.model, a.warranty, a.created_at,
    c.name, c.phone, sc.slug AS centre, sv.slug AS service, sv.name_en AS service_name,
    DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS date, s.slot_time AS time, j.estimated_cost, j.final_charge
  FROM appointments a JOIN customers c ON c.id = a.customer_id JOIN service_centers sc ON sc.id = a.center_id
  JOIN services sv ON sv.id = a.service_id JOIN appointment_slots s ON s.id = a.slot_id
  LEFT JOIN repair_jobs j ON j.appointment_id = a.id`;

const listRow = (r) => ({
  id: r.id, reference: r.reference, status: r.status, source: r.source, deviceType: r.device_type, brand: r.brand, model: r.model,
  warranty: r.warranty, name: r.name, phone: r.phone, centre: r.centre, service: r.service, serviceName: r.service_name,
  date: r.date, time: hhmm(r.time), estimatedCost: r.estimated_cost, finalCharge: r.final_charge, createdAt: iso(r.created_at),
});


async function appointmentDetail(appointmentId) {
  const a = await one(`${LIST_SQL} WHERE a.id = ?`, [appointmentId]);
  if (!a) throw new HttpError(404, 'not_found', 'No such appointment');
  const extra = await one(`SELECT a.serial_number, a.problem, a.customer_notes, a.consent_at, a.updated_at, c.email, c.id AS customer_id,
      j.received_at, j.completed_at FROM appointments a JOIN customers c ON c.id = a.customer_id
      LEFT JOIN repair_jobs j ON j.appointment_id = a.id WHERE a.id = ?`, [appointmentId]);
  const history = await query(`SELECT h.status, h.public_note, h.created_at, ad.username FROM appointment_status_history h
      LEFT JOIN admins ad ON ad.id = h.admin_id WHERE h.appointment_id = ? ORDER BY h.id`, [appointmentId]);
  const notes = await query(`SELECT n.id, n.note, n.created_at, ad.username FROM internal_notes n
      LEFT JOIN admins ad ON ad.id = n.admin_id WHERE n.appointment_id = ? ORDER BY n.id`, [appointmentId]);
  const visits = await one('SELECT COUNT(*) AS n FROM appointments WHERE customer_id = ?', [extra.customer_id]);
  return {
    ...listRow(a), email: extra.email, serialNumber: extra.serial_number, problem: extra.problem, customerNotes: extra.customer_notes,
    consentAt: iso(extra.consent_at), updatedAt: iso(extra.updated_at), receivedAt: iso(extra.received_at), completedAt: iso(extra.completed_at),
    customerVisits: visits.n,
    history: history.map((h) => ({ status: h.status, note: h.public_note, at: iso(h.created_at), by: h.username })),
    internalNotes: notes.map((n) => ({ id: n.id, note: n.note, at: iso(n.created_at), by: n.username })),
  };
}

const walkInSchema = z.object({
  centre: text(1, 40), deviceType: z.enum(DEVICE_TYPES), brand: text(1, 60), model: optionalText(80), serialNumber: optionalText(80),
  service: text(1, 60), problem: text(2, 1000), warranty: z.enum(WARRANTY).default('unknown'),
  date: dateStr.optional(), time: timeStr.optional(), name: text(2, 100), phone, email: z.union([z.literal(''), z.email().max(150)]).optional().transform((v) => v || null),
  notes: optionalText(500), source: z.enum(['walkin', 'phone']).default('walkin'),
  status: z.enum(['requested', 'confirmed', 'received']).optional(),
  force: z.boolean().default(false),
});

const centreSchema = z.object({
  name_en: text(2, 120), name_hi: text(2, 120), address_en: optionalText(300), address_hi: optionalText(300),
  phone: z.union([z.literal(''), z.null(), z.string().trim().regex(/^\+?[0-9 -]{8,20}$/)]).optional().transform((v) => v || null),
  maps_url: z.union([z.literal(''), z.null(), z.url({ protocol: /^https$/ }).max(500)]).optional().transform((v) => v || null),
  authorization_note: optionalText(200), hours_confirmed: bool, enabled: bool,
  slot_minutes: z.coerce.number().int().refine((n) => [15, 20, 30, 45, 60, 90, 120].includes(n)),
  slot_capacity: z.coerce.number().int().min(1).max(50),
}).partial();

const hoursSchema = z.array(z.object({
  weekday: z.number().int().min(0).max(6), closed: z.boolean(), opens: timeStr.nullable().optional(), closes: timeStr.nullable().optional(),
}).refine((h) => h.closed || (h.opens && h.closes && h.opens < h.closes), 'Opening time must be before closing time')).length(7);

const productSchema = z.object({
  category: text(1, 60), name: text(2, 120), brand: optionalText(60), description_en: optionalText(500), description_hi: optionalText(500),
  // Images are served from this site only.
  image_url: z.union([z.literal(''), z.null(), z.string().regex(/^\/[A-Za-z0-9/_.-]{1,290}$/)]).optional().transform((v) => v || null),
  price: money.optional(), stock: z.coerce.number().int().min(0).max(9999).optional(), enabled: bool.optional(), sort_order: z.coerce.number().int().min(-999).max(9999).optional(),
});

const SETTINGS = {
  business_name: text(2, 120), phone: z.string().trim().regex(/^\+?[0-9 -]{8,20}$/).or(z.literal('')),
  whatsapp: z.string().trim().regex(/^\d{10,15}$/).or(z.literal('')), email: z.email().max(150).or(z.literal('')),
  facebook_url: z.url({ protocol: /^https$/ }).max(300).or(z.literal('')), instagram_url: z.url({ protocol: /^https$/ }).max(300).or(z.literal('')),
  youtube_url: z.url({ protocol: /^https$/ }).max(300).or(z.literal('')),
  booking_window_days: z.coerce.number().int().min(1).max(180).transform(String),
  min_notice_minutes: z.coerce.number().int().min(0).max(2880).transform(String),
  auto_confirm: bool.transform(String),
};

export function adminRoutes() {
  const r = Router();
  r.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  r.post('/login', ...loginLimits, login);
  r.use(requireAdmin);
  r.get('/session', session);
  r.post('/logout', logout);
  r.post('/password', changePassword);

  // ---------- Dashboard ----------
  r.get('/dashboard', async (req, res) => {
    const today = nowIST().date, month = `${today.slice(0, 7)}-01`;
    const [k] = await query(`SELECT
        (SELECT COUNT(*) FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id WHERE s.slot_date = ? AND a.status <> 'cancelled') AS today,
        (SELECT COUNT(*) FROM appointments WHERE status = 'requested') AS awaiting_confirmation,
        (SELECT COUNT(*) FROM appointments WHERE status IN (?)) AS in_workshop,
        (SELECT COUNT(*) FROM appointments WHERE status = 'awaiting_approval') AS awaiting_approval,
        (SELECT COUNT(*) FROM appointments WHERE status = 'ready') AS ready,
        (SELECT COUNT(*) FROM customer_enquiries WHERE status = 'new') AS new_enquiries,
        (SELECT COUNT(*) FROM orders WHERE status = 'placed') AS new_orders,
        (SELECT COUNT(*) FROM repair_jobs j JOIN appointments a ON a.id = j.appointment_id WHERE a.status = 'completed' AND j.completed_at >= ?) AS completed_month,
        (SELECT COALESCE(SUM(j.final_charge), 0) FROM repair_jobs j JOIN appointments a ON a.id = j.appointment_id WHERE a.status = 'completed' AND j.completed_at >= ?) AS charged_month`,
    [today, ACTIVE, month, month]);
    const upcoming = await query(`${LIST_SQL} WHERE s.slot_date >= ? AND a.status IN ('requested', 'confirmed') ORDER BY s.slot_date, s.slot_time, a.id LIMIT 8`, [today]);
    ok(res, {
      today, kpis: {
        today: k.today, awaitingConfirmation: k.awaiting_confirmation, inWorkshop: k.in_workshop, awaitingApproval: k.awaiting_approval,
        ready: k.ready, newEnquiries: k.new_enquiries, newOrders: k.new_orders, completedThisMonth: k.completed_month, chargedThisMonth: Number(k.charged_month),
      },
      upcoming: upcoming.map(listRow),
    });
  });

  // ---------- Health ----------
  r.get('/health', async (req, res) => { ok(res, await health()); });

  // ---------- Appointments ----------
  r.get('/appointments', async (req, res) => {
    const f = validate(listSchema, req.query);
    const { sql, params } = appointmentFilter(f);
    const size = 25;
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM appointments a JOIN customers c ON c.id = a.customer_id
        JOIN service_centers sc ON sc.id = a.center_id JOIN appointment_slots s ON s.id = a.slot_id ${sql}`, params);
    const rows = await query(`${LIST_SQL} ${sql} ORDER BY s.slot_date DESC, s.slot_time DESC, a.id DESC LIMIT ? OFFSET ?`, [...params, size, (f.page - 1) * size]);
    ok(res, { total, page: f.page, pageSize: size, items: rows.map(listRow) });
  });

  r.get('/appointments.csv', async (req, res) => {
    const f = validate(listSchema, req.query);
    const { sql, params } = appointmentFilter(f);
    const rows = await query(`${LIST_SQL} ${sql} ORDER BY s.slot_date, s.slot_time, a.id LIMIT 20000`, params);
    const head = ['Reference', 'Status', 'Date', 'Time', 'Centre', 'Service', 'Customer', 'Mobile', 'Device', 'Brand', 'Model', 'Warranty', 'Source', 'Estimate', 'Final charge', 'Created (UTC)'];
    const lines = rows.map((r2) => [r2.reference, r2.status, r2.date, hhmm(r2.time), r2.centre, r2.service_name, r2.name, r2.phone, r2.device_type, r2.brand, r2.model, r2.warranty, r2.source, r2.estimated_cost, r2.final_charge, r2.created_at].map(csvCell).join(','));
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="appointments-${nowIST().date}.csv"`);
    // BOM so Excel opens Hindi names correctly.
    res.send(`﻿${head.join(',')}\r\n${lines.join('\r\n')}\r\n`);
  });

  r.get('/appointments/:id', async (req, res) => ok(res, await appointmentDetail(validate(id, req.params.id))));

  r.post('/appointments', async (req, res) => {
    const input = validate(walkInSchema, req.body);
    const now = nowIST();
    // A walk-in without a time is recorded in the current slot of the day.
    if (!input.date || !input.time) {
      const centre = await centreBySlug(pool, input.centre);
      const day = await availability(pool, centre, now.date, { admin: true });
      const current = [...day.slots].reverse().find((s) => s.time <= now.time) ?? day.slots[0];
      input.date = now.date;
      input.time = current?.time ?? now.time.replace(/:\d\d$/, ':00');
      // The customer is already at the counter: record them even if online bookings have filled this hour.
      input.force = true;
    }
    const status = input.status ?? (input.source === 'walkin' ? 'received' : 'confirmed');
    const created = await createAppointment({ ...input, consent: false }, { source: input.source, adminId: req.admin.id, force: input.force, status });
    console.log(`[admin] ${req.admin.id} created ${created.reference} (${input.source})`);
    ok(res, await appointmentDetail(created.id), 201);
  });

  r.patch('/appointments/:id', async (req, res) => {
    const appointmentId = validate(id, req.params.id);
    const p = validate(z.object({
      deviceType: z.enum(DEVICE_TYPES), brand: text(1, 60), model: optionalText(80), serialNumber: optionalText(80),
      problem: text(2, 1000), warranty: z.enum(WARRANTY), name: text(2, 100), email: z.union([z.literal(''), z.email().max(150)]).transform((v) => v || null),
    }).partial(), req.body);
    const map = { deviceType: 'device_type', brand: 'brand', model: 'model', serialNumber: 'serial_number', problem: 'problem', warranty: 'warranty' };
    const set = Object.fromEntries(Object.entries(p).filter(([k]) => map[k]).map(([k, v]) => [map[k], v]));
    const a = await one('SELECT customer_id FROM appointments WHERE id = ?', [appointmentId]);
    if (!a) throw new HttpError(404, 'not_found', 'No such appointment');
    if (Object.keys(set).length) await query('UPDATE appointments SET ? WHERE id = ?', [set, appointmentId]);
    if (p.name !== undefined || p.email !== undefined) {
      const c = {};
      if (p.name !== undefined) c.name = p.name;
      if (p.email !== undefined) c.email = p.email;
      try { await query('UPDATE customers SET ? WHERE id = ?', [c, a.customer_id]); } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'duplicate', 'A customer with this name and mobile already exists');
        throw err;
      }
    }
    ok(res, await appointmentDetail(appointmentId));
  });

  r.post('/appointments/:id/status', async (req, res) => {
    const appointmentId = validate(id, req.params.id);
    const { status, note, force } = validate(z.object({ status: z.enum(STATUSES), note: optionalText(500), force: z.boolean().default(false) }), req.body);
    await transaction(async (conn) => {
      const [[a]] = await conn.query('SELECT a.id, a.status, a.slot_id, a.center_id FROM appointments a WHERE a.id = ? FOR UPDATE', [appointmentId]);
      if (!a) throw new HttpError(404, 'not_found', 'No such appointment');
      if (a.status === status && !note) return;
      if (a.status === 'cancelled' && status !== 'cancelled') {
        // Bringing a cancelled booking back takes a place again, so the slot is checked under its lock.
        const [[slot]] = await conn.query("SELECT s.center_id, DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS date, s.slot_time FROM appointment_slots s WHERE s.id = ?", [a.slot_id]);
        const [[centre]] = await conn.query('SELECT * FROM service_centers WHERE id = ?', [slot.center_id]);
        await lockSlot(conn, centre, slot.date, hhmm(slot.slot_time), { admin: true, force, ignoreAppointmentId: a.id });
      }
      await conn.query('UPDATE appointments SET status = ? WHERE id = ?', [status, a.id]);
      await conn.query('INSERT INTO appointment_status_history (appointment_id, status, public_note, admin_id) VALUES (?, ?, ?, ?)', [a.id, status, note, req.admin.id]);
      if (status === 'received') await conn.query('UPDATE repair_jobs SET received_at = COALESCE(received_at, ?) WHERE appointment_id = ?', [utcNow(), a.id]);
      if (status === 'completed') await conn.query('UPDATE repair_jobs SET completed_at = ? WHERE appointment_id = ?', [utcNow(), a.id]);
      if (a.status === 'completed' && status !== 'completed') await conn.query('UPDATE repair_jobs SET completed_at = NULL WHERE appointment_id = ?', [a.id]);
    });
    ok(res, await appointmentDetail(appointmentId));
  });

  r.post('/appointments/:id/reschedule', async (req, res) => {
    const appointmentId = validate(id, req.params.id);
    const { date, time, note, force } = validate(z.object({ date: dateStr, time: timeStr, note: optionalText(500), force: z.boolean().default(false) }), req.body);
    await transaction(async (conn) => {
      const [[a]] = await conn.query(`SELECT a.id, a.status, a.center_id, DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS date, s.slot_time
          FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id WHERE a.id = ? FOR UPDATE`, [appointmentId]);
      if (!a) throw new HttpError(404, 'not_found', 'No such appointment');
      if (['completed', 'cancelled'].includes(a.status)) throw new HttpError(409, 'invalid_state', 'Completed or cancelled appointments cannot be moved');
      const [[centre]] = await conn.query('SELECT * FROM service_centers WHERE id = ?', [a.center_id]);
      const slotId = await lockSlot(conn, centre, date, time, { admin: true, force, ignoreAppointmentId: a.id });
      await conn.query('UPDATE appointments SET slot_id = ? WHERE id = ?', [slotId, a.id]);
      const publicNote = note ?? `Moved to ${date} at ${time}`;
      await conn.query('INSERT INTO appointment_status_history (appointment_id, status, public_note, admin_id) VALUES (?, ?, ?, ?)', [a.id, a.status, publicNote, req.admin.id]);
    });
    ok(res, await appointmentDetail(appointmentId));
  });

  r.post('/appointments/:id/notes', async (req, res) => {
    const appointmentId = validate(id, req.params.id);
    const { note } = validate(z.object({ note: text(1, 2000) }), req.body);
    if (!(await one('SELECT id FROM appointments WHERE id = ?', [appointmentId]))) throw new HttpError(404, 'not_found', 'No such appointment');
    await query('INSERT INTO internal_notes (appointment_id, admin_id, note) VALUES (?, ?, ?)', [appointmentId, req.admin.id, note]);
    ok(res, await appointmentDetail(appointmentId), 201);
  });

  r.put('/appointments/:id/job', async (req, res) => {
    const appointmentId = validate(id, req.params.id);
    const j = validate(z.object({ estimatedCost: money.optional(), finalCharge: money.optional() }), req.body);
    const set = {};
    if (j.estimatedCost !== undefined) set.estimated_cost = j.estimatedCost;
    if (j.finalCharge !== undefined) set.final_charge = j.finalCharge;
    if (!(await one('SELECT id FROM appointments WHERE id = ?', [appointmentId]))) throw new HttpError(404, 'not_found', 'No such appointment');
    if (Object.keys(set).length) {
      await query('INSERT INTO repair_jobs SET appointment_id = ?, ? ON DUPLICATE KEY UPDATE ?', [appointmentId, set, set]);
    }
    ok(res, await appointmentDetail(appointmentId));
  });

  r.get('/availability', async (req, res) => {
    const { centre, date } = validate(z.object({ centre: text(1, 40), date: dateStr }), req.query);
    ok(res, await availability(pool, await centreBySlug(pool, centre), date, { admin: true }));
  });

  // ---------- Centres, hours and holidays ----------
  r.get('/centres', async (req, res) => {
    const centres = await query('SELECT * FROM service_centers ORDER BY id');
    const hours = await query('SELECT * FROM business_hours ORDER BY center_id, weekday');
    ok(res, centres.map((c) => ({
      id: c.id, slug: c.slug, name_en: c.name_en, name_hi: c.name_hi, brand: c.brand, address_en: c.address_en, address_hi: c.address_hi,
      phone: c.phone, maps_url: c.maps_url, authorization_note: c.authorization_note, hours_confirmed: Boolean(c.hours_confirmed),
      enabled: Boolean(c.enabled), slot_minutes: c.slot_minutes, slot_capacity: c.slot_capacity,
      hours: hours.filter((h) => h.center_id === c.id).map((h) => ({ weekday: h.weekday, closed: Boolean(h.is_closed), opens: hhmm(h.opens), closes: hhmm(h.closes) })),
    })));
  });

  r.patch('/centres/:id', async (req, res) => {
    const centreId = validate(id, req.params.id);
    const set = validate(centreSchema, req.body);
    if (!Object.keys(set).length) throw new HttpError(400, 'invalid', 'Nothing to change');
    const r2 = await query('UPDATE service_centers SET ? WHERE id = ?', [set, centreId]);
    if (!r2.affectedRows) throw new HttpError(404, 'not_found', 'No such centre');
    ok(res, {});
  });

  r.put('/centres/:id/hours', async (req, res) => {
    const centreId = validate(id, req.params.id);
    const hours = validate(hoursSchema, req.body);
    if (new Set(hours.map((h) => h.weekday)).size !== 7) throw new HttpError(400, 'invalid', 'Give each day once');
    await transaction(async (conn) => {
      for (const h of hours) {
        await conn.query(`INSERT INTO business_hours (center_id, weekday, opens, closes, is_closed) VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE opens = VALUES(opens), closes = VALUES(closes), is_closed = VALUES(is_closed)`,
        [centreId, h.weekday, h.closed ? null : h.opens, h.closed ? null : h.closes, h.closed ? 1 : 0]);
      }
    });
    ok(res, {});
  });

  r.get('/blocked-dates', async (req, res) => {
    const rows = await query(`SELECT b.id, DATE_FORMAT(b.blocked_on, '%Y-%m-%d') AS date, b.reason, c.slug AS centre
        FROM blocked_dates b LEFT JOIN service_centers c ON c.id = b.center_id WHERE b.blocked_on >= ? ORDER BY b.blocked_on`, [nowIST().date]);
    ok(res, rows);
  });

  r.post('/blocked-dates', async (req, res) => {
    const b = validate(z.object({ date: dateStr, centre: z.string().max(40).nullable().optional(), reason: optionalText(150) }), req.body);
    const centre = b.centre ? await centreBySlug(pool, b.centre) : null;
    const booked = await one(`SELECT COUNT(*) AS n FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id
        WHERE s.slot_date = ? AND a.status NOT IN ('cancelled', 'completed') ${centre ? 'AND a.center_id = ?' : ''}`, centre ? [b.date, centre.id] : [b.date]);
    const [r2] = await pool.query('INSERT INTO blocked_dates (center_id, blocked_on, reason) VALUES (?, ?, ?)', [centre?.id ?? null, b.date, b.reason]);
    // Existing bookings on that day are left alone; the reply says how many need to be moved or cancelled.
    ok(res, { id: r2.insertId, existingBookings: booked.n }, 201);
  });

  r.delete('/blocked-dates/:id', async (req, res) => {
    await query('DELETE FROM blocked_dates WHERE id = ?', [validate(id, req.params.id)]);
    ok(res, {});
  });

  // ---------- Services ----------
  r.get('/services', async (req, res) => {
    const rows = await query(`SELECT s.*, GROUP_CONCAT(DISTINCT c.slug) AS centres, GROUP_CONCAT(DISTINCT d.device_type) AS devices
        FROM services s LEFT JOIN service_center_services x ON x.service_id = s.id LEFT JOIN service_centers c ON c.id = x.center_id
        LEFT JOIN service_device_types d ON d.service_id = s.id GROUP BY s.id ORDER BY s.sort_order, s.id`);
    ok(res, rows.map((s) => ({ id: s.id, slug: s.slug, name_en: s.name_en, name_hi: s.name_hi, featured: Boolean(s.featured), enabled: Boolean(s.enabled),
      sort_order: s.sort_order, centres: s.centres ? s.centres.split(',') : [], devices: s.devices ? s.devices.split(',') : [] })));
  });

  r.patch('/services/:id', async (req, res) => {
    const set = validate(z.object({ name_en: text(2, 120), name_hi: text(2, 120), featured: bool, enabled: bool, sort_order: z.coerce.number().int().min(-999).max(9999) }).partial(), req.body);
    if (!Object.keys(set).length) throw new HttpError(400, 'invalid', 'Nothing to change');
    const r2 = await query('UPDATE services SET ? WHERE id = ?', [set, validate(id, req.params.id)]);
    if (!r2.affectedRows) throw new HttpError(404, 'not_found', 'No such service');
    ok(res, {});
  });

  // ---------- Products ----------
  r.get('/products', async (req, res) => {
    const categories = await query('SELECT id, slug, name_en, name_hi FROM product_categories ORDER BY sort_order, id');
    const products = await query('SELECT p.*, c.slug AS category FROM products p JOIN product_categories c ON c.id = p.category_id ORDER BY p.sort_order, p.id');
    ok(res, { categories, products: products.map(({ category_id, created_at, updated_at, ...p }) => ({ ...p, enabled: Boolean(p.enabled), updated_at: iso(updated_at), created_at: iso(created_at), category_id })) });
  });

  const categoryId = async (slug) => {
    const c = await one('SELECT id FROM product_categories WHERE slug = ?', [slug]);
    if (!c) throw new HttpError(400, 'invalid', 'Unknown category', { category: 'choose' });
    return c.id;
  };

  r.post('/products', async (req, res) => {
    const { category, ...p } = validate(productSchema, req.body);
    const [r2] = await pool.query('INSERT INTO products SET ?', [{ ...p, category_id: await categoryId(category) }]);
    ok(res, { id: r2.insertId }, 201);
  });

  r.patch('/products/:id', async (req, res) => {
    const { category, ...p } = validate(productSchema.partial(), req.body);
    const set = { ...p, ...(category && { category_id: await categoryId(category) }) };
    if (!Object.keys(set).length) throw new HttpError(400, 'invalid', 'Nothing to change');
    const r2 = await query('UPDATE products SET ? WHERE id = ?', [set, validate(id, req.params.id)]);
    if (!r2.affectedRows) throw new HttpError(404, 'not_found', 'No such product');
    ok(res, {});
  });

  // The admin screen shrinks photos before sending them, so 2 MB is plenty. Read only after the session check above.
  r.post('/products/photo', express.raw({ type: ['image/webp', 'image/jpeg'], limit: '2mb' }), async (req, res) => {
    ok(res, { url: await savePhoto(req.body) }, 201);
  });

  // Rows from the Excel upload. A product with the same name is updated, others are added; all rows are saved or none.
  // Only the columns that were filled in are sent, so an empty cell never erases what is already there.
  r.post('/products/import', async (req, res) => {
    const { products } = validate(z.object({ products: z.array(productSchema).min(1).max(500) }), req.body);
    const categories = Object.fromEntries((await query('SELECT id, slug FROM product_categories')).map((c) => [c.slug, c.id]));
    const result = await transaction(async (conn) => {
      const count = { created: 0, updated: 0 };
      for (const [i, { category, ...all }] of products.entries()) {
        if (!categories[category]) throw new HttpError(400, 'invalid', `Unknown category "${category}"`, { [`products.${i}.category`]: 'choose' });
        const given = req.body.products[i];
        const set = { ...Object.fromEntries(Object.entries(all).filter(([k]) => k in given)), category_id: categories[category] };
        const [[existing]] = await conn.query('SELECT id FROM products WHERE name = ? ORDER BY id LIMIT 1 FOR UPDATE', [all.name]);
        if (existing) { await conn.query('UPDATE products SET ? WHERE id = ?', [set, existing.id]); count.updated++; }
        else { await conn.query('INSERT INTO products SET ?', [set]); count.created++; }
      }
      return count;
    });
    console.log(`[admin] imported products: ${result.created} new, ${result.updated} updated`);
    ok(res, result);
  });

  r.delete('/products/:id', async (req, res) => {
    await query('DELETE FROM products WHERE id = ?', [validate(id, req.params.id)]);
    ok(res, {});
  });

  // ---------- Orders ----------
  r.get('/orders', async (req, res) => {
    ok(res, await listOrders(validate(z.object({ status: z.enum(ORDER_STATUSES).optional(), page: z.coerce.number().int().min(1).max(10_000).default(1) }), req.query)));
  });

  r.patch('/orders/:id', async (req, res) => {
    const { status } = validate(z.object({ status: z.enum(ORDER_STATUSES) }), req.body);
    await setOrderStatus(validate(id, req.params.id), status);
    ok(res, {});
  });

  // ---------- Enquiries ----------
  r.get('/enquiries', async (req, res) => {
    const f = validate(z.object({ status: z.enum(ENQUIRY_STATUSES).optional(), topic: z.enum(ENQUIRY_TOPICS).optional(), page: z.coerce.number().int().min(1).default(1) }), req.query);
    const where = [], params = [];
    if (f.status) { where.push('e.status = ?'); params.push(f.status); }
    if (f.topic) { where.push('e.topic = ?'); params.push(f.topic); }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM customer_enquiries e ${w}`, params);
    const rows = await query(`SELECT e.*, p.name AS product FROM customer_enquiries e LEFT JOIN products p ON p.id = e.product_id ${w} ORDER BY e.id DESC LIMIT 25 OFFSET ?`, [...params, (f.page - 1) * 25]);
    ok(res, { total, page: f.page, pageSize: 25, items: rows.map((e) => ({ id: e.id, name: e.name, phone: e.phone, email: e.email, topic: e.topic, product: e.product, message: e.message, status: e.status, createdAt: iso(e.created_at) })) });
  });

  r.patch('/enquiries/:id', async (req, res) => {
    const { status } = validate(z.object({ status: z.enum(ENQUIRY_STATUSES) }), req.body);
    const r2 = await query('UPDATE customer_enquiries SET status = ? WHERE id = ?', [status, validate(id, req.params.id)]);
    if (!r2.affectedRows) throw new HttpError(404, 'not_found', 'No such enquiry');
    ok(res, {});
  });

  // ---------- Settings ----------
  r.get('/settings', async (req, res) => {
    const s = await getSettings(pool);
    ok(res, Object.fromEntries(Object.keys(SETTINGS).map((k) => [k, s[k] ?? ''])));
  });

  r.patch('/settings', async (req, res) => {
    const set = validate(z.object(SETTINGS).partial().strict(), req.body);
    for (const [k, v] of Object.entries(set)) {
      await query('INSERT INTO business_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [k, String(v)]);
    }
    ok(res, {});
  });

  return r;
}
