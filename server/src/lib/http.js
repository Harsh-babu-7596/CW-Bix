import { z } from 'zod';

/** Every error the API sends has a stable code the frontend can translate, and an HTTP status that matches. */
export class HttpError extends Error {
  constructor(status, code, message = code, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const ok = (res, data, status = 200) => res.status(status).json({ ok: true, data });

export function validate(schema, value) {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const fields = {};
  for (const i of r.error.issues) fields[i.path.join('.') || '_'] ??= i.message;
  throw new HttpError(400, 'invalid', 'Some fields are missing or not valid', fields);
}

const DB_DOWN = new Set(['ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ENOTFOUND', 'ER_CON_COUNT_ERROR']);

export function notFound(req, res) {
  res.status(404).json({ ok: false, error: { code: 'not_found', message: 'No such API route' } });
}

// Express 5 passes rejected promises from async handlers here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ ok: false, error: { code: err.code, message: err.message, ...(err.fields && { fields: err.fields }) } });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: { code: 'invalid', message: 'Body is not valid JSON' } });
  if (err.type === 'entity.too.large') return res.status(413).json({ ok: false, error: { code: 'too_large', message: 'Request is too large' } });
  if (DB_DOWN.has(err.code)) {
    console.error(`[db] ${err.code}: database unavailable`);
    return res.status(503).json({ ok: false, error: { code: 'unavailable', message: 'The database is not reachable' } });
  }
  // Only the message and stack are logged: never request bodies, which hold customer details.
  console.error(`[error] ${req.method} ${req.path}:`, err.stack ?? err);
  res.status(500).json({ ok: false, error: { code: 'generic', message: 'Something went wrong' } });
}

// Shared field rules, matching the frontend's.
export const phone = z.string().transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '')).pipe(z.string().regex(/^[6-9]\d{9}$/, 'mobile'));
export const optionalText = (max) => z.string().trim().max(max).optional().transform((v) => v || null);
export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date').refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), 'date');
export const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time');
export const id = z.coerce.number().int().positive();
