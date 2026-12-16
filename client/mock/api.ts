import type { Plugin } from 'vite';
import type { AppointmentInput, Tracking } from '../src/lib/api';

/**
 * A stand-in backend for `npm run dev:mock` only, so every screen can be tried before the real one exists.
 * Bookings live in memory and vanish on restart. Nothing here is included in a build.
 */
export function mockApi(): Plugin {
  const booked: (Tracking & { phone: string; key: string })[] = [];
  const times = Array.from({ length: 10 }, (_, i) => `${10 + i}:30`);
  const istNow = () => new Date(Date.now() + 5.5 * 36e5).toISOString();
  const taken = (centre: string, date: string, time: string) => booked.some((b) => b.centre === centre && b.date === date && b.time === time);

  const handle = (path: string, q: URLSearchParams, body: Record<string, string>): [number, unknown] => {
    const ok = (data: unknown): [number, unknown] => [200, { ok: true, data }];
    const fail = (status: number, code: string): [number, unknown] => [status, { ok: false, error: { code, message: code } }];
    if (path === '/availability') {
      const date = q.get('date') ?? '', centre = q.get('centre') ?? '';
      const closed = new Date(`${date}T00:00:00Z`).getUTCDay() === 1;
      return ok({ date, closed, slots: closed ? [] : times.map((time, i) => ({ time, available: i !== 2 && !taken(centre, date, time) && `${date}T${time}` > istNow() })) });
    }
    if (path === '/appointments') {
      const a = body as unknown as AppointmentInput;
      const again = booked.find((b) => b.key === a.requestKey);
      if (again) return ok(again);
      if (taken(a.centre, a.date, a.time)) return fail(409, 'slot_full');
      const row = {
        reference: `CW-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => '23456789ABCDEFGHJKMNPQRSTVWXYZ'[n % 30]).join('')}`,
        status: 'requested' as const, centre: a.centre, date: a.date, time: a.time, deviceType: a.deviceType, brand: a.brand, service: a.service,
        estimatedCost: null, updates: [{ status: 'requested' as const, note: null, at: new Date().toISOString() }], phone: a.phone, key: a.requestKey,
      };
      booked.push(row);
      return ok({ reference: row.reference, status: row.status, date: row.date, time: row.time });
    }
    if (path === '/appointments/track') {
      const b = booked.find((x) => x.reference === body.reference && x.phone === body.phone);
      if (!b) return fail(404, 'not_found');
      const { phone: _p, key: _k, ...open } = b;
      void _p; void _k;
      return ok(open);
    }
    if (path === '/enquiries') return ok({ id: 1 });
    return fail(404, 'generic');
  };

  return {
    name: 'mock-api', apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        const url = new URL(req.url ?? '/', 'http://x');
        let raw = '';
        req.on('data', (c) => { raw += c; });
        req.on('end', () => {
          const [status, json] = handle(url.pathname, url.searchParams, raw ? JSON.parse(raw) : {});
          setTimeout(() => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(json)); }, 350);
        });
      });
    },
  };
}
