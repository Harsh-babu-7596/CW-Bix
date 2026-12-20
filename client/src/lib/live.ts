import { useEffect, useState } from 'react';
import type { CentreId, L } from '../config/business';

/**
 * GET /api/site: what the shop has switched on in the admin area (services, centres, products, booking window).
 * Pages are prerendered from src/config so they work and rank without JavaScript or a backend;
 * once this arrives, booking and the product list follow the admin's choices.
 */
export interface LiveSite {
  business: { bookingWindowDays: number; phone: string | null; whatsapp: string | null; email: string | null };
  centres: { id: CentreId }[];
  services: { slug: string; name: L; centres: CentreId[]; devices: string[] }[];
  products: { id: number; category: string; name: string; brand: string | null; description: L | null; image: string | null; price: number | null; /** Most pieces in one online order; 0 = cannot be bought online */ canOrder: number }[];
}

export type LiveProduct = LiveSite['products'][number];

const watchers = new Set<(site: LiveSite) => void>();
let pending: Promise<LiveSite | null> | null = null;
export function loadSite() {
  pending ??= fetch('/api/site', { signal: AbortSignal.timeout(10000) })
    .then((r) => r.json())
    .then((j) => (j?.ok ? (j.data as LiveSite) : null))
    .catch(() => null)
    .then((d) => { if (!d) pending = null; return d; });
  return pending;
}

/** Asks the server again (after an order, or when a price or stock has changed) and updates every open section. */
export async function refreshSite() {
  pending = null;
  const site = await loadSite();
  if (site) watchers.forEach((w) => w(site));
}

/** null until loaded, and stays null when the backend is not there (the built-in lists are used then). */
export function useLiveSite() {
  const [site, setSite] = useState<LiveSite | null>(null);
  useEffect(() => {
    let on = true;
    loadSite().then((d) => on && setSite(d));
    watchers.add(setSite);
    return () => { on = false; watchers.delete(setSite); };
  }, []);
  return site;
}
