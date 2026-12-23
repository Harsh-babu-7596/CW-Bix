import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { record, resetMetrics, snapshot } from '../../src/lib/metrics.js';

const T = Date.parse('2026-12-23T10:30:00Z'), MIN = 60_000;
const chrome = 'Mozilla/5.0 Chrome/140';
const view = (over = {}) => ({ path: '/', status: 200, ms: 5, page: true, ip: '1.1.1.1', agent: chrome, ...over });
beforeEach(resetMetrics);

test('one person opening three pages is one visitor', () => {
  for (const path of ['/', '/hp-service-center', '/track-service']) record(view({ path }), T);
  record(view({ ip: '2.2.2.2' }), T);
  const s = snapshot(T);
  assert.deepEqual([s.activeNow, s.day.visitors, s.day.views], [2, 2, 4]);
});

test('someone who left is no longer active, but still a visitor of the day', () => {
  record(view(), T - 2 * 60 * MIN);
  const s = snapshot(T);
  assert.deepEqual([s.activeNow, s.day.visitors], [0, 1]);
  assert.equal(s.perHour.at(-3).visitors, 1);
});

test('staff, robots and health checks are not visitors; day-old numbers are dropped', () => {
  record(view({ path: '/admin/orders' }), T);
  record(view({ path: '/api/admin/orders', page: false }), T);
  record(view({ agent: 'Googlebot/2.1' }), T);
  record(view({ path: '/api/health', page: false }), T);
  record(view(), T - 25 * 60 * MIN);
  assert.equal(snapshot(T).day.visitors, 0);
});

test('errors keep no customer details and answer times are summarised', () => {
  record(view({ path: '/api/admin/orders/12345', page: false, status: 500 }), T);
  for (let i = 1; i <= 100; i++) record(view({ path: '/api/site', page: false, ms: i, status: i === 1 ? 429 : 200 }), T);
  const s = snapshot(T);
  assert.equal(s.problems[0].what, '/api/admin/orders/#');
  assert.deepEqual([s.day.errors, s.day.limited], [1, 1]);
  assert.ok(s.api.slowMs >= 94 && s.api.slowMs <= 97);
  assert.ok(!JSON.stringify(s).includes('1.1.1.1'));
});
