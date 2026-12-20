import type { Plugin } from 'vite';
import { productCategories, services } from '../src/config/services.ts';
import type { AppointmentInput, OrderInput, OrderTracking, Tracking } from '../src/lib/api';

/**
 * A stand-in backend for `npm run dev:mock` only, so every screen can be tried before the real one exists.
 * Bookings live in memory and vanish on restart. Nothing here is included in a build.
 */
export function mockApi(): Plugin {
  const booked: (Tracking & { phone: string; key: string })[] = [];
  // Made-up products with "Sample" names, so that nobody mistakes them for real prices.
  const product = (id: number, category: string, name: string, price: number | null, stock: number, en: string) => ({ id, category, name, brand: null as string | null, description: { en, hi: en }, image: null as string | null, price, stock });
  const products = [
    product(1, 'laptops', 'Sample laptop 15"', 42990, 3, 'For trying the cart. Not a real product.'),
    product(2, 'laptops', 'Sample laptop 14"', 36500, 0, 'Shows how a product out of stock looks.'),
    product(3, 'laptops', 'Sample gaming laptop', null, 0, 'Shows how a product without a price looks.'),
    product(4, 'keyboards-mice', 'Sample wireless mouse', 499.5, 9, 'For trying the cart. Not a real product.'),
    product(5, 'keyboards-mice', 'Sample keyboard', 899, 2, 'For trying the cart. Not a real product.'),
    ...['L1250', 'L4260', 'L6460', 'L8050', 'L15150'].map((m, i) => ({ ...product(10 + i, 'printers', `Epson EcoTank ${m}`, null, 0, 'Ask for the price'), brand: 'Epson', image: `/images/products/${m.toLowerCase()}.webp` })),
  ];
  const orders: (OrderTracking & { phone: string; key: string })[] = [];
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
    if (path === '/site') {
      return ok({
        business: { bookingWindowDays: 30, phone: null, whatsapp: null, email: null }, centres: ['computer-world', 'epson', 'hp'].map((id) => ({ id })), services,
        categories: productCategories, products: products.map(({ stock, ...p }) => ({ ...p, canOrder: p.price ? Math.min(stock, 5) : 0 })),
      });
    }
    if (path === '/orders') {
      const o = body as unknown as OrderInput;
      const again = orders.find((x) => x.key === o.requestKey);
      if (again) return ok(again);
      const lines = o.items.map((i) => ({ ...i, product: products.find((p) => p.id === i.productId)! }));
      if (lines.some((l) => !l.product?.price || l.product.stock < l.quantity)) return fail(409, 'out_of_stock');
      for (const l of lines) l.product.stock -= l.quantity;
      const row = {
        reference: `CWS-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => '23456789ABCDEFGHJKMNPQRSTVWXYZ'[n % 30]).join('')}`, status: 'placed' as const, total: o.total,
        placedAt: new Date().toISOString(), items: lines.map((l) => ({ name: l.product.name, price: l.product.price!, quantity: l.quantity })), phone: o.phone, key: o.requestKey,
      };
      orders.push(row);
      return ok({ reference: row.reference, status: row.status, total: row.total });
    }
    if (path === '/orders/track') {
      const o = orders.find((x) => x.reference === body.reference && x.phone === body.phone);
      return o ? ok({ reference: o.reference, status: o.status, total: o.total, placedAt: o.placedAt, items: o.items }) : fail(404, 'not_found');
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
