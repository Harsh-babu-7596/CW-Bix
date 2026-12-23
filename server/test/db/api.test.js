// Runs against a real MySQL/MariaDB database. It EMPTIES the tables, so it refuses any database
// whose name does not contain "test". Usage: CW_ENV_FILE=/path/to/test.env npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { config } from '../../src/config.js';

if (!/test/i.test(config.db.database)) {
  console.error(`Refusing to run: DB_NAME "${config.db.database}" does not contain "test". Point CW_ENV_FILE at a test database.`);
  process.exit(1);
}

const { pool, query } = await import('../../src/db.js');
const { migrate } = await import('../../src/migrate.js');
const { createApp } = await import('../../src/app.js');
const { createAppointment } = await import('../../src/services/booking.js');
const { addDays, nowIST, weekday } = await import('../../src/lib/time.js');
const bcrypt = (await import('bcryptjs')).default;

config.uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-photos-'));
let server, base;
const ORIGIN = () => base;

// Each call looks like a different visitor (the app trusts X-Forwarded-For from loopback, as it does for cloudflared),
// so the per-visitor limits only bite in the tests written for them.
const randomIp = () => `10.${Math.random() * 255 | 0}.${Math.random() * 255 | 0}.${Math.random() * 255 | 0}`;

async function call(method, path, body, { cookie, csrf, origin = ORIGIN(), ip = randomIp(), headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      'X-Forwarded-For': ip, ...(origin && { Origin: origin }), ...(cookie && { Cookie: cookie }), ...(csrf && { 'X-CSRF-Token': csrf }), ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const type = res.headers.get('content-type') ?? '';
  return { status: res.status, headers: res.headers, json: type.includes('json') ? await res.json() : null, text: type.includes('json') ? null : await res.text() };
}

/** The next open day (Tuesday to Sunday) at least `ahead` days away, in India time. */
function openDay(ahead = 2) {
  let d = addDays(nowIST().date, ahead);
  while (weekday(d) === 1) d = addDays(d, 1);
  return d;
}

const booking = (over = {}) => ({
  requestKey: crypto.randomUUID(), centre: 'computer-world', deviceType: 'laptop', brand: 'Dell', model: 'Inspiron 15',
  service: 'computer-repair', problem: 'Screen stays black after start', warranty: 'unknown', date: openDay(), time: '11:30',
  name: 'Test Customer', phone: '9876543210', consent: true, ...over,
});

before(async () => {
  await migrate(() => {});
  await query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of ['admin_sessions', 'internal_notes', 'appointment_status_history', 'repair_jobs', 'appointments', 'appointment_slots', 'order_items', 'orders', 'customers', 'customer_enquiries', 'blocked_dates', 'admins']) {
    await query(`DELETE FROM ${t}`);
  }
  await query('SET FOREIGN_KEY_CHECKS = 1');
  await query("UPDATE business_settings SET setting_value = '0' WHERE setting_key = 'auto_confirm'");
  await query("UPDATE service_centers SET slot_capacity = 2, enabled = 1, slot_minutes = 60");
  await query("UPDATE services SET enabled = 1");
  await query("UPDATE products SET price = NULL, stock = 0, enabled = 1");
  await query('INSERT INTO admins (username, password_hash) VALUES (?, ?)', ['tester', await bcrypt.hash('correct-horse-battery', 4)]);
  server = createApp({ log: false }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await pool.end();
  fs.rmSync(config.uploadDir, { recursive: true, force: true });
});

describe('public site', () => {
  test('health reports the database', async () => {
    const r = await call('GET', '/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.json.data.db, true);
  });

  test('site data hides unconfirmed hours and has no prices that were not entered', async () => {
    const r = await call('GET', '/api/site');
    assert.equal(r.status, 200);
    const byId = Object.fromEntries(r.json.data.centres.map((c) => [c.id, c]));
    assert.ok(byId['computer-world'].hours.length === 7);
    assert.equal(byId.epson.hours, null);
    assert.ok(r.json.data.products.every((p) => p.price === null));
  });

  test('security headers are set and CORS is not opened', async () => {
    const r = await call('GET', '/api/health', undefined, { headers: { Origin: 'https://evil.example' } });
    assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('access-control-allow-origin'), null);
    assert.equal(r.headers.get('x-powered-by'), null);
  });

  test('unknown API path is a JSON 404', async () => {
    const r = await call('GET', '/api/nope');
    assert.equal(r.status, 404);
    assert.equal(r.json.error.code, 'not_found');
  });
});

describe('availability', () => {
  test('an open day lists hourly slots from 10:30', async () => {
    const r = await call('GET', `/api/availability?centre=computer-world&date=${openDay()}`);
    assert.equal(r.status, 200);
    assert.equal(r.json.data.closed, false);
    assert.equal(r.json.data.slots[0].time, '10:30');
    assert.equal(r.json.data.slots.at(-1).time, '19:30');
    assert.ok(r.json.data.slots.every((s) => s.available));
  });

  test('Monday is closed', async () => {
    let d = addDays(nowIST().date, 2);
    while (weekday(d) !== 1) d = addDays(d, 1);
    const r = await call('GET', `/api/availability?centre=computer-world&date=${d}`);
    assert.equal(r.json.data.closed, true);
  });

  test('past dates and dates beyond the window are closed', async () => {
    assert.equal((await call('GET', `/api/availability?centre=computer-world&date=${addDays(nowIST().date, -1)}`)).json.data.closed, true);
    assert.equal((await call('GET', `/api/availability?centre=computer-world&date=${addDays(nowIST().date, 60)}`)).json.data.closed, true);
  });

  test('bad input is rejected', async () => {
    assert.equal((await call('GET', '/api/availability?centre=computer-world&date=2026-02-30')).status, 400);
    assert.equal((await call('GET', `/api/availability?centre=nowhere&date=${openDay()}`)).status, 400);
  });
});

describe('booking', () => {
  let first;
  test('a valid booking gets a reference and waits for confirmation', async () => {
    const body = booking();
    const r = await call('POST', '/api/appointments', body);
    assert.equal(r.status, 201, JSON.stringify(r.json));
    assert.match(r.json.data.reference, /^CW-[2-9A-Z]{8}$/);
    assert.equal(r.json.data.status, 'requested');
    first = { ...body, reference: r.json.data.reference };
  });

  test('the same requestKey twice returns the same booking', async () => {
    const r = await call('POST', '/api/appointments', first);
    assert.equal(r.status, 200);
    assert.equal(r.json.data.reference, first.reference);
    const [{ n }] = await query('SELECT COUNT(*) AS n FROM appointments');
    assert.equal(n, 1);
  });

  test('validation: bad phone, no consent, service not at that centre', async () => {
    assert.equal((await call('POST', '/api/appointments', booking({ phone: '12345' }))).status, 400);
    assert.equal((await call('POST', '/api/appointments', booking({ consent: false }))).status, 400);
    const wrong = await call('POST', '/api/appointments', booking({ centre: 'epson', service: 'computer-repair' }));
    assert.equal(wrong.status, 400);
    assert.equal(wrong.json.error.fields.service, 'choose');
  });

  test('a time that is not on the schedule is refused', async () => {
    const r = await call('POST', '/api/appointments', booking({ time: '23:00' }));
    assert.equal(r.status, 409);
  });

  test('twenty customers racing for one slot: exactly the capacity gets in', async () => {
    const date = openDay(3);
    const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) =>
      createAppointment(booking({ date, time: '14:30', name: `Racer ${i}`, phone: `98000000${String(i).padStart(2, '0')}` }))));
    const okCount = results.filter((r) => r.status === 'fulfilled').length;
    const full = results.filter((r) => r.status === 'rejected' && r.reason.code === 'slot_full').length;
    assert.equal(okCount, 2);
    assert.equal(full, 18, results.filter((r) => r.status === 'rejected' && r.reason.code !== 'slot_full').map((r) => r.reason.message).join('; '));
    const slot = (await call('GET', `/api/availability?centre=computer-world&date=${date}`)).json.data.slots.find((s) => s.time === '14:30');
    assert.equal(slot.available, false);
    const r = await call('POST', '/api/appointments', booking({ date, time: '14:30' }));
    assert.equal(r.status, 409);
    assert.equal(r.json.error.code, 'slot_full');
  });

  test('the same requestKey sent at the same moment books once', async () => {
    const body = booking({ date: openDay(4), time: '12:30' });
    const results = await Promise.all(Array.from({ length: 5 }, () => createAppointment(body)));
    assert.equal(new Set(results.map((r) => r.reference)).size, 1);
  });

  test('requests from another website are refused', async () => {
    const r = await call('POST', '/api/appointments', booking(), { origin: 'https://evil.example' });
    assert.equal(r.status, 403);
    const form = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    assert.equal(form.status, 415);
  });

  test('tracking needs the right mobile number and hides internal notes', async () => {
    const wrong = await call('POST', '/api/appointments/track', { reference: first.reference, phone: '9999999999' });
    assert.equal(wrong.status, 404);
    const unknown = await call('POST', '/api/appointments/track', { reference: 'CW-ZZZZZZZZ', phone: first.phone });
    assert.equal(unknown.status, 404);
    assert.deepEqual(unknown.json.error, wrong.json.error);
    const r = await call('POST', '/api/appointments/track', { reference: first.reference.toLowerCase(), phone: `+91 ${first.phone}` });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.status, 'requested');
    assert.equal(r.json.data.centre, 'computer-world');
    assert.equal(r.json.data.updates.length, 1);
    assert.equal(JSON.stringify(r.json).includes('internal'), false);
  });

  test('enquiries are stored; the bot trap stores nothing', async () => {
    const r = await call('POST', '/api/enquiries', { name: 'Asha', phone: '9123456789', topic: 'product', message: 'Price of L3250?' });
    assert.equal(r.status, 201);
    const bot = await call('POST', '/api/enquiries', { name: 'Bot', phone: '9123456789', message: 'Buy now cheap', website: 'x' });
    assert.equal(bot.status, 201);
    const [{ n }] = await query('SELECT COUNT(*) AS n FROM customer_enquiries');
    assert.equal(n, 1);
  });
});

describe('admin', () => {
  let cookie, csrf, apptId;
  const admin = (method, path, body, opts = {}) => call(method, `/api/admin${path}`, body, { cookie, csrf, ...opts });

  test('needs a session', async () => {
    assert.equal((await call('GET', '/api/admin/dashboard')).status, 401);
  });

  test('wrong password is refused, right one sets an HTTP-only cookie', async () => {
    const bad = await call('POST', '/api/admin/login', { username: 'tester', password: 'wrong-password' });
    assert.equal(bad.status, 401);
    const good = await call('POST', '/api/admin/login', { username: 'tester', password: 'correct-horse-battery' });
    assert.equal(good.status, 200);
    const set = good.headers.get('set-cookie');
    assert.match(set, /HttpOnly/i);
    assert.match(set, /SameSite=Strict/i);
    assert.match(set, /Path=\/api\/admin/);
    cookie = set.split(';')[0];
    csrf = good.json.data.csrfToken;
    const [row] = await query('SELECT token_hash FROM admin_sessions');
    assert.ok(!set.includes(row.token_hash), 'the cookie holds the token, the database only its hash');
  });

  test('writes without the CSRF token are refused', async () => {
    const r = await call('POST', '/api/admin/appointments/1/notes', { note: 'x' }, { cookie });
    assert.equal(r.status, 403);
    assert.equal(r.json.error.code, 'csrf');
  });

  test('dashboard and list', async () => {
    const d = await admin('GET', '/dashboard');
    assert.equal(d.status, 200);
    assert.ok(d.json.data.kpis.awaitingConfirmation >= 1);
    const l = await admin('GET', '/appointments?q=Test%20Customer');
    assert.equal(l.status, 200);
    assert.ok(l.json.data.total >= 1);
    apptId = l.json.data.items.find((i) => i.name === 'Test Customer').id;
  });

  test('confirm with a public note, add a private note, set the estimate', async () => {
    let r = await admin('POST', `/appointments/${apptId}/status`, { status: 'confirmed', note: 'See you at 11:30' });
    assert.equal(r.status, 200);
    r = await admin('POST', `/appointments/${apptId}/notes`, { note: 'Customer sounded unsure about warranty - internal' });
    assert.equal(r.status, 201);
    r = await admin('PUT', `/appointments/${apptId}/job`, { estimatedCost: 1500 });
    assert.equal(r.json.data.estimatedCost, 1500);
    const { reference, phone } = r.json.data;
    const t = await call('POST', '/api/appointments/track', { reference, phone });
    assert.equal(t.json.data.status, 'confirmed');
    assert.equal(t.json.data.estimatedCost, 1500);
    assert.equal(t.json.data.updates.at(-1).note, 'See you at 11:30');
    assert.ok(!JSON.stringify(t.json).includes('unsure about warranty'));
  });

  test('reschedule into a full slot is refused, into a free one works', async () => {
    const full = await admin('POST', `/appointments/${apptId}/reschedule`, { date: openDay(3), time: '14:30' });
    assert.equal(full.status, 409);
    const r = await admin('POST', `/appointments/${apptId}/reschedule`, { date: openDay(3), time: '15:30' });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.time, '15:30');
  });

  test('cancelling frees the place; reopening checks it again', async () => {
    const date = openDay(3);
    const list = (await admin('GET', `/appointments?from=${date}&to=${date}`)).json.data.items.filter((i) => i.time === '14:30');
    assert.equal(list.length, 2);
    await admin('POST', `/appointments/${list[0].id}/status`, { status: 'cancelled', note: 'Customer called to cancel' });
    const filler = await call('POST', '/api/appointments', booking({ date, time: '14:30', name: 'Late Comer', phone: '9811111111' }));
    assert.equal(filler.status, 201);
    const reopen = await admin('POST', `/appointments/${list[0].id}/status`, { status: 'confirmed' });
    assert.equal(reopen.status, 409);
    assert.equal(reopen.json.error.code, 'slot_full');
  });

  test('walk-in goes straight to received', async () => {
    const r = await admin('POST', '/appointments', { centre: 'epson', deviceType: 'printer', brand: 'Epson', model: 'L3250', service: 'epson-ecotank', problem: 'Faint print', name: 'Walk In', phone: '9822222222' });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    assert.equal(r.json.data.status, 'received');
    assert.equal(r.json.data.source, 'walkin');
    assert.ok(r.json.data.receivedAt);
  });

  test('walk-ins are always recorded, even when the current hour is full', async () => {
    const body = { centre: 'computer-world', deviceType: 'desktop', brand: 'Dell', service: 'computer-repair', problem: 'No display' };
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await admin('POST', '/appointments', { ...body, name: `Counter ${i}`, phone: `981234560${i}` })).status);
    assert.deepEqual(codes, [201, 201, 201, 201]);
  });

  test('CSV export neutralises formulas', async () => {
    await query("UPDATE customers SET name = '=HYPERLINK(\"x\")' WHERE phone = '9822222222'");
    const r = await admin('GET', '/appointments.csv');
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /text\/csv/);
    assert.ok(r.text.includes(`"'=HYPERLINK(""x"")"`));
  });

  test('a holiday closes the day for customers', async () => {
    const date = openDay(5);
    const r = await admin('POST', '/blocked-dates', { date, centre: null, reason: 'Diwali' });
    assert.equal(r.status, 201);
    const a = await call('GET', `/api/availability?centre=epson&date=${date}`);
    assert.equal(a.json.data.closed, true);
    await admin('DELETE', `/blocked-dates/${r.json.data.id}`);
  });

  test('disabling a service stops new bookings for it', async () => {
    const s = (await admin('GET', '/services')).json.data.find((x) => x.slug === 'hardware-upgrade');
    await admin('PATCH', `/services/${s.id}`, { enabled: false });
    const r = await call('POST', '/api/appointments', booking({ service: 'hardware-upgrade', time: '16:30' }));
    assert.equal(r.status, 400);
    await admin('PATCH', `/services/${s.id}`, { enabled: true });
  });

  test('settings accept only known keys', async () => {
    assert.equal((await admin('PATCH', '/settings', { is_admin: '1' })).status, 400);
    assert.equal((await admin('PATCH', '/settings', { auto_confirm: true })).status, 200);
    const r = await call('POST', '/api/appointments', booking({ time: '17:30', phone: '9833333333' }));
    assert.equal(r.json.data.status, 'confirmed');
    await admin('PATCH', '/settings', { auto_confirm: false });
  });

  test('products: price stays empty unless entered; only site images allowed', async () => {
    assert.equal((await admin('POST', '/products', { category: 'printers', name: 'Test', image_url: 'https://evil.example/x.png' })).status, 400);
    const c = await admin('POST', '/products', { category: 'printers', name: 'Epson L3250', brand: 'Epson' });
    assert.equal(c.status, 201);
    const p = (await admin('GET', '/products')).json.data.products.find((x) => x.id === c.json.data.id);
    assert.equal(p.price, null);
    await admin('DELETE', `/products/${c.json.data.id}`);
  });

  test('product photos: real images only, stored once under a safe name, signed-in staff only', async () => {
    const send = (bytes, { type = 'image/jpeg', as = { Cookie: cookie, 'X-CSRF-Token': csrf }, origin = base } = {}) => fetch(`${base}/api/admin/products/photo`, { method: 'POST', headers: { 'Content-Type': type, Origin: origin, ...as }, body: bytes });
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 7)]);
    const first = await send(jpeg);
    assert.equal(first.status, 201);
    const { url } = (await first.json()).data;
    assert.match(url, /^\/uploads\/[0-9a-f]{24}\.jpg$/);
    assert.equal((await (await send(jpeg)).json()).data.url, url);
    const photo = await fetch(base + url);
    assert.equal(photo.headers.get('content-type'), 'image/jpeg');
    assert.match(photo.headers.get('cache-control'), /immutable/);
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), jpeg);

    assert.equal((await send(Buffer.from(`<svg onload="alert(1)">${' '.repeat(200)}</svg>`))).status, 400);
    assert.equal((await send(jpeg, { type: 'image/svg+xml' })).status, 415);
    assert.equal((await send(Buffer.concat([jpeg, Buffer.alloc(2 * 1024 * 1024)]))).status, 413);
    assert.equal((await send(jpeg, { as: {} })).status, 401);
    assert.equal((await send(jpeg, { as: { Cookie: cookie } })).status, 403);
    assert.equal((await send(jpeg, { origin: 'https://evil.example' })).status, 403);
    assert.equal(fs.readdirSync(config.uploadDir).length, 1);
    assert.equal((await fetch(`${base}/uploads/..%2f..%2fpackage.json`)).status >= 400, true);

    const made = (await admin('POST', '/products', { category: 'printers', name: 'With photo', image_url: url })).json.data.id;
    assert.equal((await call('GET', '/api/site')).json.data.products.find((p) => p.id === made).image, url);
    await admin('DELETE', `/products/${made}`);
  });

  test('health: checks, visitors and totals, for signed-in staff only', async () => {
    await fetch(base, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/140', 'X-Forwarded-For': '10.1.2.3' } });
    const r = await admin('GET', '/health');
    assert.equal(r.status, 200);
    const h = r.json.data;
    assert.ok(['Database', 'Backup', 'Disk', 'Memory'].every((n) => h.checks.some((c) => c.name === n && ['ok', 'warn', 'bad'].includes(c.level))));
    assert.equal(h.days.length, 14);
    assert.ok(h.days.at(-1).bookings > 0);
    assert.ok(h.totals.customers > 0);
    assert.equal(h.live.perHour.length, 24);
    assert.equal((await call('GET', '/api/admin/health')).status, 401);
  });

  test('products from Excel: new ones are added, same names updated, empty cells kept, all or nothing', async () => {
    const row = { name: 'Import test mouse', category: 'keyboards-mice', brand: 'Acme', price: 350, stock: 4 };
    assert.deepEqual((await admin('POST', '/products/import', { products: [row] })).json.data, { created: 1, updated: 0 });
    assert.deepEqual((await admin('POST', '/products/import', { products: [{ name: 'import TEST mouse', category: 'keyboards-mice', price: 375 }] })).json.data, { created: 0, updated: 1 });
    const find = async (name) => (await admin('GET', '/products')).json.data.products.find((p) => p.name.toLowerCase() === name);
    const p = await find('import test mouse');
    assert.deepEqual([p.price, p.stock, p.brand], [375, 4, 'Acme']);
    assert.equal((await admin('POST', '/products/import', { products: [{ name: 'Half done', category: 'keyboards-mice' }, { name: 'Bad', category: 'nope' }] })).status, 400);
    assert.equal(await find('half done'), undefined);
    assert.equal((await admin('POST', '/products/import', { products: Array.from({ length: 300 }, (_, i) => ({ name: `Bulk ${i}`, category: 'peripherals', description_en: 'x'.repeat(300) })) })).json.data.created, 300);
    await query("DELETE FROM products WHERE name LIKE 'Bulk %' OR id = ?", [p.id]);
    assert.equal((await call('POST', '/api/admin/products/import', { products: [row] })).status, 401);
  });

  test('logout ends the session', async () => {
    assert.equal((await admin('POST', '/logout')).status, 200);
    assert.equal((await admin('GET', '/session')).status, 401);
  });
});

describe('orders', () => {
  let a, b, cookie, csrf;
  const admin = (method, path, body) => call(method, `/api/admin${path}`, body, { cookie, csrf });
  const order = (items, total, over = {}) => call('POST', '/api/orders', { requestKey: crypto.randomUUID(), items, total, name: 'Shop Customer', phone: '9811111111', consent: true, ...over });
  const stock = async (id) => (await query('SELECT stock FROM products WHERE id = ?', [id]))[0].stock;

  before(async () => {
    const r = await call('POST', '/api/admin/login', { username: 'tester', password: 'correct-horse-battery' });
    cookie = r.headers.get('set-cookie').split(';')[0]; csrf = r.json.data.csrfToken;
    a = (await admin('POST', '/products', { category: 'peripherals', name: 'Test pen drive', price: 499.5, stock: 3 })).json.data.id;
    b = (await admin('POST', '/products', { category: 'peripherals', name: 'No price yet', stock: 3 })).json.data.id;
  });
  after(async () => { await query('DELETE FROM products WHERE id IN (?)', [[a, b]]); });

  test('the site says how many can be ordered, and 0 without a price', async () => {
    const { products } = (await call('GET', '/api/site')).json.data;
    assert.equal(products.find((p) => p.id === a).canOrder, 3);
    assert.equal(products.find((p) => p.id === b).canOrder, 0);
    assert.ok(!('stock' in products[0]));
  });

  test('an order takes stock, can be tracked, and cancelling returns the stock once', async () => {
    const r = await order([{ productId: a, quantity: 2 }], 999);
    assert.equal(r.status, 201);
    assert.match(r.json.data.reference, /^CWS-[A-Z0-9]{8}$/);
    assert.equal(r.json.data.total, 999);
    assert.equal(await stock(a), 1);
    const { reference } = r.json.data;
    const t = await call('POST', '/api/orders/track', { reference, phone: '98111 11111' });
    assert.deepEqual(t.json.data.items, [{ name: 'Test pen drive', price: 499.5, quantity: 2 }]);
    assert.equal((await call('POST', '/api/orders/track', { reference, phone: '9822222222' })).status, 404);

    const row = (await admin('GET', '/orders?status=placed')).json.data.items.find((o) => o.reference === reference);
    assert.equal(row.phone, '9811111111');
    assert.equal((await admin('PATCH', `/orders/${row.id}`, { status: 'ready' })).status, 200);
    assert.equal((await admin('PATCH', `/orders/${row.id}`, { status: 'cancelled' })).status, 200);
    assert.equal((await admin('PATCH', `/orders/${row.id}`, { status: 'cancelled' })).status, 409);
    assert.equal(await stock(a), 3);
  });

  test('a changed price, no price, hidden product, too many or a made-up total are refused and take no stock', async () => {
    assert.equal((await order([{ productId: a, quantity: 1 }], 1)).json.error.code, 'price_changed');
    assert.equal((await order([{ productId: b, quantity: 1 }], 1)).json.error.code, 'out_of_stock');
    assert.equal((await order([{ productId: a, quantity: 4 }], 1998)).json.error.code, 'out_of_stock');
    assert.equal((await order([{ productId: a, quantity: 6 }], 2997)).status, 400);
    assert.equal((await order([{ productId: a, quantity: 5 }, { productId: a, quantity: 5 }], 4995)).json.error.code, 'out_of_stock');
    await admin('PATCH', `/products/${a}`, { enabled: false });
    assert.equal((await order([{ productId: a, quantity: 1 }], 499.5)).json.error.code, 'out_of_stock');
    await admin('PATCH', `/products/${a}`, { enabled: true });
    assert.equal(await stock(a), 3);
  });

  test('the same request twice is one order', async () => {
    const requestKey = crypto.randomUUID();
    const both = await Promise.all([1, 2].map(() => order([{ productId: a, quantity: 1 }], 499.5, { requestKey })));
    assert.equal(both[0].json.data.reference, both[1].json.data.reference);
    assert.equal(await stock(a), 2);
  });

  test('ten customers at once cannot buy more than there is', async () => {
    const all = await Promise.all(Array.from({ length: 10 }, (_, i) => order([{ productId: a, quantity: 1 }], 499.5, { phone: `98000000${10 + i}` })));
    assert.equal(all.filter((r) => r.status === 201).length, 2);
    assert.equal(await stock(a), 0);
  });

  test('orders need a signed-in admin to read or change', async () => {
    assert.equal((await call('GET', '/api/admin/orders')).status, 401);
  });
});

describe('rate limits', () => {
  test('repeated wrong logins are blocked', async () => {
    let last;
    for (let i = 0; i < 7; i++) last = await call('POST', '/api/admin/login', { username: 'tester', password: `nope-${i}` }, { ip: '10.9.9.9' });
    assert.equal(last.status, 429);
    assert.equal(last.json.error.code, 'rate_limited');
  });

  test('guessing mobile numbers for a reference is blocked', async () => {
    let last;
    for (let i = 0; i < 12; i++) last = await call('POST', '/api/appointments/track', { reference: 'CW-ABCDEFGH', phone: `98765${String(i).padStart(5, '0')}` }, { ip: '10.9.9.8' });
    assert.equal(last.status, 429);
  });

  test('one visitor cannot flood bookings', async () => {
    const codes = [];
    for (let i = 0; i < 10; i++) codes.push((await call('POST', '/api/appointments', booking({ phone: '12' }), { ip: '10.9.9.7' })).status);
    assert.equal(codes.at(-1), 429);
  });
});
