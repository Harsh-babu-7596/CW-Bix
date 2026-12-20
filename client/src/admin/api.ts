/** Admin API client: the session cookie is HTTP-only, and every write carries the CSRF token from the session. */
let csrf = '';
export const setCsrf = (t: string) => { csrf = t; };

export class AdminError extends Error {
  constructor(public code: string, message: string, public fields?: Record<string, string>) { super(message); }
}

type Handler = () => void;
let onSignedOut: Handler = () => {};
export const whenSignedOut = (h: Handler) => { onSignedOut = h; };

/** A Blob (a product photo) is sent as it is; everything else as JSON. */
export async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const blob = body instanceof Blob ? body : null;
  let res: Response;
  try {
    res = await fetch(`/api/admin${path}`, {
      method, credentials: 'same-origin',
      headers: { ...(body !== undefined && { 'Content-Type': blob ? blob.type : 'application/json' }), ...(method !== 'GET' && { 'X-CSRF-Token': csrf }) },
      body: body === undefined ? undefined : blob ?? JSON.stringify(body),
      signal: AbortSignal.timeout(blob ? 60000 : 20000),
    });
  } catch { throw new AdminError('offline', 'The server is not reachable. Check the connection and try again.'); }
  const json = await res.json().catch(() => null) as { ok: boolean; data: T; error?: { code: string; message: string; fields?: Record<string, string> } } | null;
  if (!json) throw new AdminError('offline', 'The server gave an unexpected answer.');
  if (!json.ok) {
    if (res.status === 401 && path !== '/login') onSignedOut();
    throw new AdminError(json.error?.code ?? 'generic', json.error?.message ?? 'Something went wrong', json.error?.fields);
  }
  return json.data;
}

export const get = <T,>(p: string) => req<T>('GET', p);
export const post = <T,>(p: string, b?: unknown) => req<T>('POST', p, b ?? {});
export const patch = <T,>(p: string, b: unknown) => req<T>('PATCH', p, b);
export const put = <T,>(p: string, b: unknown) => req<T>('PUT', p, b);
export const del = <T,>(p: string) => req<T>('DELETE', p);

/** What /session and /login return. */
export interface Session { username: string; csrfToken: string; expiresAt: string }

export interface Row {
  id: number; reference: string; status: string; source: string; deviceType: string; brand: string; model: string | null; warranty: string;
  name: string; phone: string; centre: string; service: string; serviceName: string; date: string; time: string;
  estimatedCost: number | null; finalCharge: number | null; createdAt: string;
}
export interface Detail extends Row {
  email: string | null; serialNumber: string | null; problem: string; customerNotes: string | null; consentAt: string | null;
  receivedAt: string | null; completedAt: string | null; customerVisits: number;
  history: { status: string; note: string | null; at: string; by: string | null }[];
  internalNotes: { id: number; note: string; at: string; by: string | null }[];
}
export interface Page<T> { total: number; page: number; pageSize: number; items: T[] }
