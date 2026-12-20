import { useEffect, useState } from 'react';
import type { LiveProduct } from './live';

/** Product id to quantity. Kept in the browser, so the cart survives a reload. Names and prices always come fresh from the server. */
export type Cart = Record<number, number>;
export interface CartLine { product: LiveProduct; quantity: number }
const KEY = 'cw_cart';

/** The cart as it can be ordered right now: products that are gone are left out and quantities cut to what is available. */
export const cartLines = (cart: Cart, products: LiveProduct[]): CartLine[] =>
  products.filter((p) => cart[p.id] > 0 && p.canOrder > 0 && p.price).map((product) => ({ product, quantity: Math.min(cart[product.id], product.canOrder) }));

/** Adds in paise, so that prices like 499.50 never pick up a rounding error. */
export const cartTotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + Math.round(l.product.price! * 100) * l.quantity, 0) / 100;

function read(): Cart {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Cart;
    return Object.fromEntries(Object.entries(saved).filter(([id, n]) => Number(id) > 0 && Number.isInteger(n) && n > 0));
  } catch { return {}; }
}

export function useCart() {
  const [cart, setCart] = useState<Cart>({});
  useEffect(() => setCart(read()), []); // after the first paint, to match the prerendered page
  const save = (next: Cart) => {
    setCart(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: works for this visit */ }
  };
  const set = (id: number, quantity: number) => {
    const next = { ...cart };
    if (quantity > 0) next[id] = quantity; else delete next[id];
    save(next);
  };
  return { cart, set, clear: () => save({}) };
}
