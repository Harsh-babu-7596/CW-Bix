import { MAX_PER_ITEM } from '../constants.js';
import { iso, one, query, transaction } from '../db.js';
import { HttpError } from '../lib/http.js';
import { newReference, samePhone } from './booking.js';

const rupees = (paise) => paise / 100;
const paise = (price) => Math.round(Number(price) * 100);
const SUMMARY = 'SELECT reference, status, total FROM orders';

/** What an order may become next. Collected and cancelled are final. */
const NEXT = { placed: ['ready', 'collected', 'cancelled'], ready: ['collected', 'cancelled'], collected: [], cancelled: [] };

/**
 * Reserves products for collection at the shop. Nothing is paid online.
 * The products are locked while their stock is checked and reduced, so two customers can never both get the last piece.
 * Prices come from the database; `total` is only what the customer saw, and a difference stops the order.
 */
export async function createOrder(input) {
  try {
    return await transaction(async (conn) => {
      if (input.requestKey) {
        const [[existing]] = await conn.query(`${SUMMARY} WHERE request_key = ?`, [input.requestKey]);
        if (existing) return { ...existing, repeated: true };
      }
      const wanted = new Map();
      for (const i of input.items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);
      const ids = [...wanted.keys()];
      const [products] = await conn.query('SELECT id, name, price, stock FROM products WHERE id IN (?) AND enabled = 1 ORDER BY id FOR UPDATE', [ids]);
      const lines = ids.map((id) => {
        const p = products.find((x) => x.id === id), quantity = wanted.get(id);
        if (!p || !(p.price > 0) || p.stock < quantity) throw new HttpError(409, 'out_of_stock', p ? `${p.name} is not available in that quantity` : 'A product is no longer available');
        if (quantity > MAX_PER_ITEM) throw new HttpError(400, 'invalid', `At most ${MAX_PER_ITEM} of one product can be ordered online`, { items: 'max' });
        return { ...p, quantity };
      });
      const total = lines.reduce((sum, l) => sum + paise(l.price) * l.quantity, 0);
      if (total !== paise(input.total)) throw new HttpError(409, 'price_changed', 'A price has changed. Please check the new total.');

      for (const l of lines) await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [l.quantity, l.id]);
      const [c] = await conn.query(`INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), email = COALESCE(VALUES(email), email)`, [input.name, input.phone, input.email ?? null]);
      const reference = newReference('CWS-');
      const [r] = await conn.query('INSERT INTO orders SET ?', [{
        reference, request_key: input.requestKey ?? null, customer_id: c.insertId, total: rupees(total), customer_notes: input.notes ?? null,
        consent_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      }]);
      await conn.query('INSERT INTO order_items (order_id, product_id, name, unit_price, quantity) VALUES ?', [lines.map((l) => [r.insertId, l.id, l.name, l.price, l.quantity])]);
      return { reference, status: 'placed', total: rupees(total) };
    });
  } catch (err) {
    // The same requestKey sent twice at the same moment: the second insert fails, so answer with the first order.
    if (err.code === 'ER_DUP_ENTRY' && input.requestKey && String(err.sqlMessage).includes('request_key')) {
      const existing = await one(`${SUMMARY} WHERE request_key = ?`, [input.requestKey]);
      if (existing) return { ...existing, repeated: true };
    }
    throw err;
  }
}

const itemsOf = async (orderIds) => {
  const rows = orderIds.length ? await query('SELECT order_id, name, unit_price, quantity FROM order_items WHERE order_id IN (?) ORDER BY id', [orderIds]) : [];
  const out = {};
  for (const r of rows) (out[r.order_id] ??= []).push({ name: r.name, price: r.unit_price, quantity: r.quantity });
  return out;
};

/** Public tracking: needs the reference and the mobile number, like repairs. */
export async function trackOrder(reference, phone) {
  const o = await one('SELECT o.id, o.reference, o.status, o.total, o.created_at, c.phone FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.reference = ?', [reference]);
  if (!o || !samePhone(o.phone, phone)) throw new HttpError(404, 'not_found', 'No order matches that reference and mobile number');
  return { reference: o.reference, status: o.status, total: o.total, placedAt: iso(o.created_at), items: (await itemsOf([o.id]))[o.id] };
}

export async function listOrders({ status, page }) {
  const where = status ? 'WHERE o.status = ?' : '', params = status ? [status] : [], size = 25;
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM orders o ${where}`, params);
  const rows = await query(`SELECT o.*, c.name, c.phone, c.email FROM orders o JOIN customers c ON c.id = o.customer_id ${where} ORDER BY o.id DESC LIMIT ? OFFSET ?`, [...params, size, (page - 1) * size]);
  const items = await itemsOf(rows.map((r) => r.id));
  return {
    total, page, pageSize: size,
    items: rows.map((o) => ({ id: o.id, reference: o.reference, status: o.status, total: o.total, notes: o.customer_notes, createdAt: iso(o.created_at), name: o.name, phone: o.phone, email: o.email, items: items[o.id] ?? [] })),
  };
}

/** Moves an order on. Cancelling puts the pieces back in stock, exactly once. */
export async function setOrderStatus(orderId, status) {
  await transaction(async (conn) => {
    const [[order]] = await conn.query('SELECT status FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (!order) throw new HttpError(404, 'not_found', 'No such order');
    if (!NEXT[order.status].includes(status)) throw new HttpError(409, 'invalid_status', `This order is already ${order.status}`);
    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
    if (status === 'cancelled') {
      const [items] = await conn.query('SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL ORDER BY product_id', [orderId]);
      for (const i of items) await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [i.quantity, i.product_id]);
    }
  });
}
