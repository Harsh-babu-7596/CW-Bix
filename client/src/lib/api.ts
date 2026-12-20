import type { CentreId } from '../config/business';

/**
 * The contract between this site and the Express backend.
 * Success: { ok: true, data }. Failure: { ok: false, error: { code, message } } with a matching HTTP status.
 * Paths are relative, so the same build works locally, through a tunnel and on a domain.
 */
export const statuses = ['requested', 'confirmed', 'received', 'diagnosing', 'awaiting_approval',
  'awaiting_parts', 'repairing', 'ready', 'completed', 'cancelled'] as const;
export type Status = (typeof statuses)[number];

/** GET /api/availability?centre=epson&date=2026-12-20 (dates and times are Asia/Kolkata) */
export interface Availability { date: string; closed: boolean; slots: { time: string; available: boolean }[] }

/** POST /api/appointments */
export interface AppointmentInput {
  /** Same key on a retry means the same booking, so a double tap cannot book twice. */
  requestKey: string;
  centre: CentreId; deviceType: string; brand: string; model?: string; serialNumber?: string;
  service: string; problem: string; warranty: 'unknown' | 'yes' | 'no';
  date: string; time: string;
  name: string; phone: string; email?: string; notes?: string; consent: true;
}
export interface AppointmentCreated { reference: string; status: Status; date: string; time: string }

/** POST /api/appointments/track. POST keeps the mobile number out of URLs and logs. */
export interface Tracking {
  reference: string; status: Status; centre: CentreId; date: string; time: string;
  deviceType: string; brand: string; service: string; estimatedCost: number | null;
  updates: { status: Status; note: string | null; at: string }[];
}

/** POST /api/enquiries */
export interface EnquiryInput { name: string; phone: string; email?: string; topic: string; message: string }

/** POST /api/orders. Nothing is paid online: the customer pays when collecting. */
export interface OrderInput {
  requestKey: string;
  items: { productId: number; quantity: number }[];
  /** The total the customer saw. The server works out its own and refuses the order if they differ. */
  total: number;
  name: string; phone: string; email?: string; notes?: string; consent: true;
}
export type OrderStatus = 'placed' | 'ready' | 'collected' | 'cancelled';
export interface OrderCreated { reference: string; status: OrderStatus; total: number }
/** POST /api/orders/track */
export interface OrderTracking extends OrderCreated { placedAt: string; items: { name: string; price: number; quantity: number }[] }

export class ApiError extends Error {
  constructor(public code: string) { super(code); }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch { throw new ApiError('offline'); }
  const json = await res.json().catch(() => null) as { ok: boolean; data: T; error?: { code: string } } | null;
  // A reply that is not our JSON means the backend is not there (a proxy error page, for example).
  if (!json || typeof json.ok !== 'boolean') throw new ApiError('offline');
  if (!json.ok) throw new ApiError(json.error?.code ?? 'generic');
  return json.data;
}

export const api = {
  availability: (centre: CentreId, date: string) => call<Availability>(`/availability?centre=${centre}&date=${date}`),
  createAppointment: (input: AppointmentInput) => call<AppointmentCreated>('/appointments', input),
  track: (reference: string, phone: string) => call<Tracking>('/appointments/track', { reference, phone }),
  createOrder: (input: OrderInput) => call<OrderCreated>('/orders', input),
  trackOrder: (reference: string, phone: string) => call<OrderTracking>('/orders/track', { reference, phone }),
  enquire: (input: EnquiryInput) => call<{ id: number }>('/enquiries', input),
};

export const errorKey = (e: unknown, known: Record<string, string>) =>
  e instanceof ApiError && e.code in known ? e.code : 'generic';
