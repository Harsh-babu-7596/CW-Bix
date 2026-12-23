// HTTP behaviour that needs no database: headers, static pages, origin checks, error shapes.
// The database is pointed at a closed port, so routes that need it must fail cleanly with 503.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

process.env.DB_PORT = '1'; // nothing listens there
process.env.DB_HOST = '127.0.0.1';
const { createApp } = await import('../../src/app.js');
const { pool } = await import('../../src/db.js');

// Inside a folder starting with a dot, like the live releases in ~/.computer-world: Express refuses such full paths.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-dist-'));
const dist = path.join(temp, '.computer-world', 'release');
fs.mkdirSync(dist, { recursive: true });
const inline = 'requestAnimationFrame(function(){$RT=performance.now()});';
fs.writeFileSync(path.join(dist, 'index.html'), `<!doctype html><html data-route="/"><body><h1>Home</h1><script>${inline}</script></body></html>`);
fs.writeFileSync(path.join(dist, 'track-service.html'), '<!doctype html><h1>Track</h1>');
fs.writeFileSync(path.join(dist, 'admin.html'), '<!doctype html><div id="root"></div>');
fs.writeFileSync(path.join(dist, '404.html'), '<!doctype html><h1>Not found</h1>');
fs.mkdirSync(path.join(dist, 'assets'));
fs.writeFileSync(path.join(dist, 'assets', 'app-abc123.js'), 'console.log(1)');

let server, base;
before(async () => {
  server = createApp({ clientDir: dist, log: false }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await pool.end(); fs.rmSync(temp, { recursive: true, force: true }); });

test('pages are served with clean URLs and revalidated', async () => {
  const r = await fetch(`${base}/track-service`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Track/);
  assert.equal(r.headers.get('cache-control'), 'no-cache');
});

test('hashed assets are cached for a year', async () => {
  const r = await fetch(`${base}/assets/app-abc123.js`);
  assert.match(r.headers.get('cache-control'), /max-age=31536000, immutable/);
});

test('unknown pages get the 404 page with status 404', async () => {
  const r = await fetch(`${base}/no-such-page`);
  assert.equal(r.status, 404);
  assert.match(await r.text(), /Not found/);
});

test('admin paths get the empty shell and are not indexed', async () => {
  for (const p of ['/admin', '/admin/appointments/5']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('x-robots-tag'), /noindex/);
    assert.match(await r.text(), /id="root"/);
  }
});

test('CSP allows exactly the inline script on the pages, and nothing from other sites', async () => {
  const csp = (await fetch(base)).headers.get('content-security-policy');
  const hash = (await import('node:crypto')).createHash('sha256').update(inline).digest('base64');
  assert.ok(csp.includes(`'sha256-${hash}'`), csp);
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
});

test('security headers', async () => {
  const h = (await fetch(base)).headers;
  assert.equal(h.get('x-content-type-options'), 'nosniff');
  assert.equal(h.get('x-powered-by'), null);
  assert.match(h.get('permissions-policy'), /camera=\(\)/);
  assert.equal(h.get('referrer-policy'), 'strict-origin-when-cross-origin');
});

test('health says the database is down with 503', async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 503);
  assert.equal((await r.json()).data.db, false);
});

test('a route that needs the database answers 503 unavailable, not a crash', async () => {
  const r = await fetch(`${base}/api/site`);
  assert.equal(r.status, 503);
  assert.equal((await r.json()).error.code, 'unavailable');
});

test('POSTs from another website are refused before anything else', async () => {
  const r = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error.code, 'forbidden_origin');
});

test('non-JSON bodies are refused', async () => {
  const r = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'a=1' });
  assert.equal(r.status, 415);
});

test('broken JSON gives a clean 400', async () => {
  const r = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nope' });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error.code, 'invalid');
});

test('validation runs before the database is touched', async () => {
  const r = await fetch(`${base}/api/appointments/track`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference: 'nope', phone: '1' }) });
  assert.equal(r.status, 400);
});

test('admin API needs a session', async () => {
  const r = await fetch(`${base}/api/admin/dashboard`);
  assert.ok([401, 503].includes(r.status));
});

test('unknown API routes are JSON 404s, never the HTML page', async () => {
  const r = await fetch(`${base}/api/nope`);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type'), /json/);
});

test('API responses are never cached', async () => {
  assert.equal((await fetch(`${base}/api/nope`)).headers.get('cache-control'), 'no-store');
});
