import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AdminError } from './api';
import { centres, type CentreId } from '../config/business';
import { deviceTypes, services } from '../config/services';

export const STATUS: Record<string, string> = {
  requested: 'Requested', confirmed: 'Confirmed', received: 'Device received', diagnosing: 'Diagnosing',
  awaiting_approval: 'Awaiting approval', awaiting_parts: 'Awaiting parts', repairing: 'Repairing', ready: 'Ready for pickup',
  completed: 'Completed', cancelled: 'Cancelled',
};
const tone: Record<string, string> = {
  requested: 'bg-amber-100 text-amber-900', confirmed: 'bg-blue-100 text-blue-900', ready: 'bg-emerald-100 text-emerald-900',
  completed: 'bg-slate-200 text-slate-800', cancelled: 'bg-red-100 text-red-900', awaiting_approval: 'bg-orange-100 text-orange-900',
};
export const centreName = (id: string) => centres[id as CentreId]?.name.en ?? id;
export const deviceList = deviceTypes;
export const serviceList = services;

export function Badge({ status }: { status: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold ${tone[status] ?? 'bg-violet-100 text-violet-900'}`}>{STATUS[status] ?? status}</span>;
}

export const money = (n: number | null) => (n === null ? '—' : `₹${n.toLocaleString('en-IN')}`);
export const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
export const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Loads data and reloads on demand. Errors are shown, not hidden. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);
  useEffect(() => {
    let on = true;
    setError('');
    run().then((d) => on && setData(d), (e: Error) => on && setError(e.message));
    return () => { on = false; };
  }, [run, tick]);
  return { data, error, reload: () => setTick((n) => n + 1), setData };
}

/** Runs a save, shows its error or a short confirmation. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async <T,>(fn: () => Promise<T>, done = 'Saved'): Promise<T | undefined> => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg({ ok: true, text: done }); return r; }
    catch (e) {
      const err = e as AdminError;
      const fields = err.fields ? ` (${Object.keys(err.fields).join(', ')})` : '';
      setMsg({ ok: false, text: err.message + fields });
    } finally { setBusy(false); }
  };
  return { busy, msg, run, clear: () => setMsg(null) };
}

export function Msg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return <p role={msg.ok ? 'status' : 'alert'} className={`text-[0.95rem] font-semibold ${msg.ok ? 'text-emerald-700' : 'text-danger'}`}>{msg.text}</p>;
}

export function Card({ title, children, actions, className = '' }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-4 sm:p-5 ${className}`}>
      {(title || actions) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2 className="text-lg font-semibold">{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

export function L({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`grid min-w-0 gap-1 text-[0.95rem] font-medium ${className}`}><span>{label}</span>{children}</label>;
}

export function Loading({ error }: { error?: string }) {
  return error ? <p role="alert" className="font-semibold text-danger">{error}</p> : <div className="grid gap-3" role="status" aria-label="Loading"><div className="skeleton h-8" /><div className="skeleton h-24" /></div>;
}

export const inp = 'min-h-11 w-full min-w-0 rounded-lg border border-[#8391a8] bg-white px-3 py-2 text-base';
export const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition-colors disabled:opacity-60';
export const btnPrimary = `${btn} bg-electric text-white hover:bg-electric-dark`;
export const btnLine = `${btn} border border-line bg-white hover:border-ink`;
export const btnDanger = `${btn} border border-red-300 bg-white text-danger hover:bg-red-50`;
