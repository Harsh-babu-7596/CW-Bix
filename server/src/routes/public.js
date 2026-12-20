import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { DEVICE_TYPES, ENQUIRY_TOPICS, MAX_PER_ITEM, WARRANTY } from '../constants.js';
import { pool, query } from '../db.js';
import { dateStr, HttpError, ok, optionalText, phone, timeStr, validate } from '../lib/http.js';
import { availability, centreBySlug } from '../services/availability.js';
import { createAppointment, track } from '../services/booking.js';
import { createOrder, trackOrder } from '../services/orders.js';
import { publicSite } from '../services/site.js';

const limited = (limit, minutes, extra = {}) => rateLimit({
  windowMs: minutes * 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false, ...extra,
  handler: (req, res) => res.status(429).json({ ok: false, error: { code: 'rate_limited', message: 'Too many requests. Please wait a few minutes.' } }),
});

const text = (min, max) => z.string().trim().min(min).max(max);

const appointmentSchema = z.object({
  requestKey: z.uuid().optional(),
  centre: text(1, 40),
  deviceType: z.enum(DEVICE_TYPES),
  brand: text(1, 60),
  model: optionalText(80),
  serialNumber: optionalText(80),
  service: text(1, 60),
  problem: text(5, 1000),
  warranty: z.enum(WARRANTY).default('unknown'),
  date: dateStr,
  time: timeStr,
  name: text(2, 100),
  phone,
  email: z.union([z.literal(''), z.email().max(150)]).optional().transform((v) => v || null),
  notes: optionalText(500),
  consent: z.literal(true),
});

const trackSchema = z.object({
  reference: z.string().trim().toUpperCase().regex(/^CW-[A-Z0-9]{6,12}$/),
  phone,
});

const orderSchema = z.object({
  requestKey: z.uuid().optional(),
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(MAX_PER_ITEM) })).min(1).max(20),
  /** The total the customer saw, in rupees. */
  total: z.number().positive(),
  name: text(2, 100),
  phone,
  email: z.union([z.literal(''), z.email().max(150)]).optional().transform((v) => v || null),
  notes: optionalText(500),
  consent: z.literal(true),
});

const enquirySchema = z.object({
  name: text(2, 100),
  phone,
  email: z.union([z.literal(''), z.email().max(150)]).optional().transform((v) => v || null),
  topic: z.enum(ENQUIRY_TOPICS).default('general'),
  productId: z.coerce.number().int().positive().optional(),
  message: text(5, 1000),
  // Hidden field a person never fills in. A bot that fills it gets a normal-looking reply and nothing is stored.
  website: z.string().max(200).optional(),
});

export function publicRoutes() {
  const r = Router();

  r.get('/health', async (req, res) => {
    let db = true;
    try { await pool.query('SELECT 1'); } catch { db = false; }
    res.status(db ? 200 : 503).json({ ok: db, data: { status: db ? 'up' : 'degraded', db, release: config.release } });
  });

  r.get('/site', limited(120, 1), async (req, res) => {
    ok(res, await publicSite());
  });

  r.get('/availability', limited(120, 1), async (req, res) => {
    const { centre, date } = validate(z.object({ centre: text(1, 40), date: dateStr }), req.query);
    res.set('Cache-Control', 'no-store');
    ok(res, await availability(pool, await centreBySlug(pool, centre), date));
  });

  r.post('/appointments', limited(8, 10), async (req, res) => {
    const input = validate(appointmentSchema, req.body);
    const { repeated, id, ...result } = await createAppointment(input);
    void id;
    if (!repeated) console.log(`[booking] ${result.reference} ${input.centre} ${input.date} ${input.time} ${result.status}`);
    ok(res, result, repeated ? 200 : 201);
  });

  // Ten tries per address every 15 minutes, and ten wrong numbers per reference per hour, so a number cannot be guessed.
  const perReference = limited(10, 60, { skipSuccessfulRequests: true, keyGenerator: (req) => `ref:${String(req.body?.reference ?? '').toUpperCase().slice(0, 16)}` });
  r.post('/appointments/track', limited(10, 15), perReference, async (req, res) => {
    const { reference, phone: mobile } = validate(trackSchema, req.body);
    res.set('Cache-Control', 'no-store');
    ok(res, await track(reference, mobile));
  });

  r.post('/orders', limited(6, 10), async (req, res) => {
    const { repeated, ...order } = await createOrder(validate(orderSchema, req.body));
    if (!repeated) console.log(`[order] ${order.reference} ${order.total}`);
    ok(res, order, repeated ? 200 : 201);
  });

  r.post('/orders/track', limited(10, 15), perReference, async (req, res) => {
    const { reference, phone: mobile } = validate(trackSchema.extend({ reference: z.string().trim().toUpperCase().regex(/^CWS-[A-Z0-9]{6,12}$/) }), req.body);
    ok(res, await trackOrder(reference, mobile));
  });

  r.post('/enquiries', limited(5, 10), async (req, res) => {
    const e = validate(enquirySchema, req.body);
    if (e.website) return ok(res, { id: 0 }, 201);
    if (e.productId && !(await query('SELECT id FROM products WHERE id = ? AND enabled = 1', [e.productId])).length) {
      throw new HttpError(400, 'invalid', 'Unknown product', { productId: 'choose' });
    }
    const [r2] = await pool.query('INSERT INTO customer_enquiries SET ?', [{ name: e.name, phone: e.phone, email: e.email, topic: e.topic, product_id: e.productId ?? null, message: e.message }]);
    console.log(`[enquiry] ${r2.insertId} ${e.topic}`);
    ok(res, { id: r2.insertId }, 201);
  });

  return r;
}
