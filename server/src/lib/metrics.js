import crypto from 'node:crypto';
import { monitorEventLoopDelay } from 'node:perf_hooks';

/**
 * Live numbers about the website, for the admin's Health page. Everything is kept in memory for the last 24 hours and
 * starts again from zero when the server restarts; nothing here is written to disk.
 * Visitors are counted without storing who they are: address and browser are mixed with a random value that exists only
 * in this process, so a count can never be turned back into a person.
 */
const HOUR = 3600_000, MINUTE = 60_000, ACTIVE = 5 * MINUTE;
const MAX_PEOPLE = 50_000; // enough for a very busy day; stops a flood of made-up browsers from filling the memory
const BOT = /bot|crawl|spider|slurp|preview|monitor|curl|wget|python|headless|uptime|^$/i;
const salt = crypto.randomBytes(16);
const loop = monitorEventLoopDelay({ resolution: 20 });
loop.enable();

const started = Date.now();
let hours = new Map();     // hour -> { views, people:Set, requests, errors, limited }
let recent = [];           // last 5 minutes of API answers: { at, ms }
let lastSeen = new Map();  // visitor -> time
let problems = [];         // newest server errors: { at, what, status }

const hourOf = (t) => Math.floor(t / HOUR) * HOUR;
function bucket(now) {
  const key = hourOf(now);
  if (!hours.has(key)) {
    hours.set(key, { views: 0, people: new Set(), requests: 0, errors: 0, limited: 0 });
    for (const k of hours.keys()) if (k <= key - 24 * HOUR) hours.delete(k);
  }
  return hours.get(key);
}

/** Counts one finished answer. `path` has no query string, and only its first parts are kept for errors. */
export function record({ path, status, ms, page, ip, agent }, now = Date.now()) {
  const b = bucket(now);
  b.requests++;
  if (status === 429) b.limited++;
  if (status >= 500) {
    b.errors++;
    problems = [{ at: new Date(now).toISOString(), what: path.replace(/\d+/g, '#').slice(0, 80), status }, ...problems].slice(0, 10);
  }
  const api = path.startsWith('/api/');
  if (api && path !== '/api/health') {
    recent.push({ at: now, ms });
    if (recent.length > 5000) recent = recent.slice(-2500);
  }
  if (path.startsWith('/admin') || path.startsWith('/api/admin') || path === '/api/health' || BOT.test(agent ?? '')) return;
  if (!page && !api) return;
  const who = crypto.createHash('sha256').update(salt).update(`${ip}|${agent}`).digest('base64url').slice(0, 16);
  if (page) b.views++;
  if (b.people.size < MAX_PEOPLE) b.people.add(who);
  if (lastSeen.has(who) || lastSeen.size < MAX_PEOPLE) lastSeen.set(who, now);
}

/** Express middleware: put it first, so that it sees every answer. */
export function measure(req, res, next) {
  const start = process.hrtime.bigint(), path = req.path;
  res.on('finish', () => record({
    path, status: res.statusCode, ms: Number(process.hrtime.bigint() - start) / 1e6, ip: req.ip, agent: req.get('user-agent'),
    page: req.method === 'GET' && [200, 304].includes(res.statusCode) && !path.startsWith('/api/') && (path === '/' || !path.includes('.')),
  }));
  next();
}

export function snapshot(now = Date.now()) {
  bucket(now);
  recent = recent.filter((r) => r.at > now - ACTIVE);
  for (const [who, at] of lastSeen) if (at <= now - ACTIVE) lastSeen.delete(who);
  const times = recent.map((r) => r.ms).sort((a, b) => a - b);
  const at = (q) => (times.length ? Math.round(times[Math.min(times.length - 1, Math.floor(times.length * q))]) : null);
  const people = new Set();
  const perHour = Array.from({ length: 24 }, (_, i) => {
    const hour = hourOf(now) - (23 - i) * HOUR, b = hours.get(hour);
    b?.people.forEach((p) => people.add(p));
    return { hour: new Date(hour).toISOString(), visitors: b?.people.size ?? 0, views: b?.views ?? 0, errors: b?.errors ?? 0, limited: b?.limited ?? 0 };
  });
  const sum = (k) => perHour.reduce((n, h) => n + h[k], 0);
  return {
    startedAt: new Date(started).toISOString(), activeNow: lastSeen.size,
    day: { visitors: people.size, views: sum('views'), errors: sum('errors'), limited: sum('limited') },
    api: { perMinute: Math.round(recent.length / 5), typicalMs: at(0.5), slowMs: at(0.95) },
    loopDelayMs: Math.round(loop.percentile(99) / 1e6), perHour, problems,
  };
}

/** For tests. */
export function resetMetrics() { hours = new Map(); recent = []; lastSeen = new Map(); problems = []; }
