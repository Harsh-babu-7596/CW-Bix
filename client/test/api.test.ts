import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError, errorKey } from '../src/lib/api';

const reply = (status: number, body: unknown, type = 'application/json') =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': type } })));

afterEach(() => vi.unstubAllGlobals());

describe('API client', () => {
  test('returns data on success', async () => {
    reply(200, { ok: true, data: { date: '2026-12-20', closed: false, slots: [] } });
    await expect(api.availability('epson', '2026-12-20')).resolves.toEqual({ date: '2026-12-20', closed: false, slots: [] });
  });
  test('sends bookings as JSON POST', async () => {
    reply(201, { ok: true, data: { reference: 'CW-ABCDEFGH', status: 'requested', date: '2026-12-20', time: '10:30' } });
    await api.track('CW-ABCDEFGH', '9876543210');
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('/api/appointments/track');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ reference: 'CW-ABCDEFGH', phone: '9876543210' });
  });
  test('passes the server error code through', async () => {
    reply(409, { ok: false, error: { code: 'slot_full', message: 'x' } });
    await expect(api.createAppointment({} as never)).rejects.toMatchObject({ code: 'slot_full' });
  });
  test('a tunnel or proxy error page counts as offline, never as success', async () => {
    reply(502, '<html>Bad gateway</html>', 'text/html');
    await expect(api.enquire({ name: 'a', phone: '1', topic: 'general', message: 'x' })).rejects.toMatchObject({ code: 'offline' });
  });
  test('a network failure counts as offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(api.availability('hp', '2026-12-20')).rejects.toMatchObject({ code: 'offline' });
  });
  test('errorKey falls back to generic for codes the page has no text for', () => {
    const known = { slot_full: '', offline: '' };
    expect(errorKey(new ApiError('slot_full'), known)).toBe('slot_full');
    expect(errorKey(new ApiError('weird'), known)).toBe('generic');
    expect(errorKey(new Error('x'), known)).toBe('generic');
  });
});
