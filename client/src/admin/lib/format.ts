import { centres, type CentreId } from '../../config/business';

/** Status names as staff see them. The customer-facing names are in i18n (t.track.statuses). */
export const STATUS_LABELS: Record<string, string> = {
  requested: 'Requested', confirmed: 'Confirmed', received: 'Device received', diagnosing: 'Diagnosing',
  awaiting_approval: 'Awaiting approval', awaiting_parts: 'Awaiting parts', repairing: 'Repairing', ready: 'Ready for pickup',
  completed: 'Completed', cancelled: 'Cancelled',
};

export const centreName = (id: string) => centres[id as CentreId]?.name.en ?? id;
/** ₹1,500 or a dash when there is no amount. */
export const money = (n: number | null) => (n === null ? '—' : `₹${n.toLocaleString('en-IN')}`);
/** A moment (ISO string from the server) in India time. */
export const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
/** A calendar day (YYYY-MM-DD), e.g. "Sat, 19 Dec 2026". */
export const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
