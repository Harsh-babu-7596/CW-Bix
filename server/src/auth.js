import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from './config.js';
import { one, query } from './db.js';
import { HttpError, ok, validate } from './lib/http.js';

export const COOKIE = 'cw_admin';
export const BCRYPT_COST = 12;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const utc = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
// Compared against when the username does not exist, so a wrong username takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_COST);

export function readCookie(req, name) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

function cookieOptions(req) {
  // Secure whenever the visitor reached us over HTTPS (a Cloudflare tunnel says so in X-Forwarded-Proto).
  return { httpOnly: true, sameSite: 'strict', secure: req.secure || config.production && config.publicUrl.startsWith('https:'), path: '/api/admin' };
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

/** Ten tries per address and five per username every 15 minutes; a successful login does not count. */
export const loginLimits = [
  rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, handler: tooMany }),
  rateLimit({
    windowMs: 15 * 60_000, limit: 5, skipSuccessfulRequests: true, standardHeaders: false, legacyHeaders: false, handler: tooMany,
    keyGenerator: (req) => `user:${String(req.body?.username ?? '').toLowerCase().slice(0, 50)}`,
  }),
];
function tooMany(req, res) {
  res.status(429).json({ ok: false, error: { code: 'rate_limited', message: 'Too many attempts. Please wait and try again.' } });
}

const loginSchema = z.object({ username: z.string().trim().min(1).max(50), password: z.string().min(1).max(200) });

export async function login(req, res) {
  const { username, password } = validate(loginSchema, req.body);
  const admin = await one('SELECT id, username, password_hash FROM admins WHERE username = ?', [username]);
  const valid = await bcrypt.compare(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !valid) throw new HttpError(401, 'bad_login', 'Username or password is wrong');

  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + config.sessionHours * 3600_000);
  await query('DELETE FROM admin_sessions WHERE expires_at < UTC_TIMESTAMP()');
  await query('INSERT INTO admin_sessions (token_hash, admin_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)', [sha256(token), admin.id, csrf, utc(expires)]);
  res.cookie(COOKIE, token, { ...cookieOptions(req), expires });
  console.log(`[auth] admin ${admin.id} signed in`);
  ok(res, { username: admin.username, csrfToken: csrf, expiresAt: expires.toISOString() });
}

/** Every /api/admin route except login goes through this. Writes also need the CSRF token in a header. */
export async function requireAdmin(req, res, next) {
  const token = readCookie(req, COOKIE);
  const s = token && await one(`SELECT s.token_hash, s.csrf_token, s.expires_at, a.id, a.username FROM admin_sessions s
      JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`, [sha256(token)]);
  if (!s) {
    if (token) res.clearCookie(COOKIE, cookieOptions(req));
    throw new HttpError(401, 'unauthorized', 'Please sign in');
  }
  if (!['GET', 'HEAD'].includes(req.method) && !safeEqual(req.get('x-csrf-token'), s.csrf_token)) {
    throw new HttpError(403, 'csrf', 'The page is out of date. Reload it and try again.');
  }
  req.admin = { id: s.id, username: s.username, tokenHash: s.token_hash, csrfToken: s.csrf_token, expiresAt: s.expires_at };
  next();
}

export function session(req, res) {
  ok(res, { username: req.admin.username, csrfToken: req.admin.csrfToken, expiresAt: req.admin.expiresAt.replace(' ', 'T') + 'Z' });
}

export async function logout(req, res) {
  await query('DELETE FROM admin_sessions WHERE token_hash = ?', [req.admin.tokenHash]);
  res.clearCookie(COOKIE, cookieOptions(req));
  ok(res, {});
}

export const passwordRule = z.string().min(10, 'At least 10 characters').max(200);
const changeSchema = z.object({ current: z.string().min(1).max(200), next: passwordRule });

/** Changing the password signs out every other session of that admin. */
export async function changePassword(req, res) {
  const { current, next } = validate(changeSchema, req.body);
  const admin = await one('SELECT password_hash FROM admins WHERE id = ?', [req.admin.id]);
  if (!(await bcrypt.compare(current, admin.password_hash))) throw new HttpError(400, 'invalid', 'Current password is wrong', { current: 'wrong' });
  await query('UPDATE admins SET password_hash = ? WHERE id = ?', [await bcrypt.hash(next, BCRYPT_COST), req.admin.id]);
  await query('DELETE FROM admin_sessions WHERE admin_id = ? AND token_hash <> ?', [req.admin.id, req.admin.tokenHash]);
  ok(res, {});
}
