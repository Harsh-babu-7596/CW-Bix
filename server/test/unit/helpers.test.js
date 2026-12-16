// Fast tests with no database: helpers, validation rules and the data shared with the website.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { z } from 'zod';
import { csvCell } from '../../src/lib/csv.js';
import { dateStr, HttpError, phone, timeStr, validate } from '../../src/lib/http.js';
import { addDays, fromMinutes, hhmm, minutesUntil, nowIST, toMinutes, weekday } from '../../src/lib/time.js';
import { newReference } from '../../src/services/booking.js';
import { readCookie } from '../../src/auth.js';
import { DEVICE_TYPES, STATUSES } from '../../src/constants.js';
import { CENTERS, SERVICES } from '../../src/seed.js';

// The website's own list (TypeScript; Node strips the types when importing it).
const client = await import('../../../client/src/config/services.ts');

describe('India time helpers', () => {
  test('nowIST is 5 h 30 min ahead of UTC', () => {
    const { date, time } = nowIST();
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(time, /^\d{2}:\d{2}$/);
    const expected = new Date(Date.now() + 330 * 60_000).toISOString();
    assert.equal(`${date}T${time}`, expected.slice(0, 16));
  });
  test('addDays crosses months and leap years', () => {
    assert.equal(addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(addDays('2027-02-28', 1), '2027-03-01');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  });
  test('weekday: 0 is Sunday', () => {
    assert.equal(weekday('2026-12-20'), 0);
    assert.equal(weekday('2026-12-21'), 1);
  });
  test('minutes and HH:MM round-trip', () => {
    assert.equal(toMinutes('10:30'), 630);
    assert.equal(fromMinutes(630), '10:30');
    assert.equal(fromMinutes(65), '01:05');
    assert.equal(hhmm('19:30:00'), '19:30');
    assert.equal(hhmm(null), null);
  });
  test('minutesUntil treats the time as India time', () => {
    const { date, time } = nowIST();
    assert.ok(Math.abs(minutesUntil(date, time)) < 1.01);
  });
});

describe('validation rules', () => {
  test('mobile numbers are normalised to 10 digits', () => {
    for (const v of ['9876543210', '+91 98765 43210', '+919876543210', '919876543210', '09876543210', '98765-43210']) {
      assert.equal(phone.parse(v), '9876543210', v);
    }
  });
  test('invalid mobile numbers are refused', () => {
    for (const v of ['12345', '5876543210', '98765432100', 'abcdefghij', '']) assert.equal(phone.safeParse(v).success, false, v);
  });
  test('dates must exist on the calendar', () => {
    assert.equal(dateStr.safeParse('2026-12-20').success, true);
    for (const v of ['2026-02-30', '2026-13-01', '20-12-2026', '2026-1-5']) assert.equal(dateStr.safeParse(v).success, false, v);
  });
  test('times are 24-hour HH:MM', () => {
    assert.equal(timeStr.safeParse('23:59').success, true);
    for (const v of ['24:00', '9:30', '10:60', '10:30:00']) assert.equal(timeStr.safeParse(v).success, false, v);
  });
  test('validate throws a 400 with one message per field', () => {
    const schema = z.object({ a: z.string().min(2), b: z.number() });
    assert.throws(() => validate(schema, { a: 'x' }), (e) => e instanceof HttpError && e.status === 400 && e.code === 'invalid' && Boolean(e.fields.a && e.fields.b));
    assert.deepEqual(validate(schema, { a: 'ok', b: 1 }), { a: 'ok', b: 1 });
  });
});

describe('booking references', () => {
  test('format has no look-alike characters', () => {
    for (let i = 0; i < 2000; i++) assert.match(newReference(), /^CW-[2-9ABCDEFGHJKMNPQRSTVWXYZ]{8}$/);
  });
  test('are not repeated in a large sample', () => {
    const seen = new Set(Array.from({ length: 20000 }, newReference));
    assert.equal(seen.size, 20000);
  });
});

describe('CSV export cells', () => {
  test('formulas are neutralised', () => {
    for (const v of ['=1+1', '+1', '-1', '@SUM(A1)']) assert.ok(csvCell(v).startsWith("'"), v);
  });
  test('quotes, commas and line breaks are escaped', () => {
    assert.equal(csvCell('a,b'), '"a,b"');
    assert.equal(csvCell('say "hi"'), '"say ""hi"""');
    assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
    assert.equal(csvCell(null), '');
    assert.equal(csvCell(1500), '1500');
  });
});

describe('cookies', () => {
  test('reads one cookie among several', () => {
    const req = { headers: { cookie: 'lang=hi; cw_admin=abc%2Bdef; other=1' } };
    assert.equal(readCookie(req, 'cw_admin'), 'abc+def');
    assert.equal(readCookie(req, 'missing'), null);
    assert.equal(readCookie({ headers: {} }, 'cw_admin'), null);
  });
});

describe('data shared by the website and the database', () => {
  // The website lists services from client/src/config/services.ts; the database is seeded from server/src/seed.js.
  // If they drift apart, customers could pick a service the server does not know.
  test('every website service exists in the seed with the same centres and devices', () => {
    const seed = new Map(SERVICES.map(([slug, , , centres, devices]) => [slug, { centres: [...centres].sort(), devices: [...devices].sort() }]));
    assert.equal(client.services.length, seed.size);
    for (const s of client.services) {
      assert.ok(seed.has(s.slug), `missing in seed: ${s.slug}`);
      assert.deepEqual([...s.centres].sort(), seed.get(s.slug).centres, `centres differ: ${s.slug}`);
      assert.deepEqual([...s.devices].sort(), seed.get(s.slug).devices, `devices differ: ${s.slug}`);
    }
  });
  test('device types match', () => {
    assert.deepEqual([...client.deviceTypes], DEVICE_TYPES);
  });
  test('centre ids match', () => {
    assert.deepEqual(CENTERS.map((c) => c.slug).sort(), ['computer-world', 'epson', 'hp']);
  });
  test('the website knows every status the server can send', async () => {
    const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../../../client/src/lib/api.ts', import.meta.url), 'utf8'));
    for (const s of STATUSES) assert.ok(src.includes(`'${s}'`), s);
  });
});

describe('database connection security', async () => {
  const { dbTransport } = await import('../../src/config.js');
  const withEnv = (vars, fn) => {
    const old = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
    Object.assign(process.env, vars);
    try { return fn(); } finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  };
  const clean = { DB_SSL: '', DB_ALLOW_PUBLIC_KEY_RETRIEVAL: '', DB_SSL_CA: '' };

  test('MySQL 8 key retrieval is allowed for a database on this machine (CI and the shop PC)', () => withEnv(clean, () => {
    for (const host of ['127.0.0.1', 'localhost', '::1']) assert.equal(dbTransport(host).allowPublicKeyRetrieval, true, host);
  }));
  test('never for a database on another machine', () => withEnv(clean, () => {
    assert.deepEqual(dbTransport('db.example.com'), { allowPublicKeyRetrieval: false });
  }));
  test('DB_SSL=true uses verified TLS and no key retrieval', () => withEnv({ ...clean, DB_SSL: 'true' }, () => {
    assert.deepEqual(dbTransport('db.example.com'), { allowPublicKeyRetrieval: false, ssl: { rejectUnauthorized: true } });
    assert.equal(dbTransport('127.0.0.1').allowPublicKeyRetrieval, false);
  }));
  test('an explicit setting wins', () => withEnv({ ...clean, DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'false' }, () => {
    assert.equal(dbTransport('127.0.0.1').allowPublicKeyRetrieval, false);
  }));
});
