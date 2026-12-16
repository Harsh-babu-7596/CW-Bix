import { useCallback, useEffect, useState } from 'react';
import type { AdminError } from '../api';

/** Loads data when `deps` change, and again on reload(). Errors are shown, not hidden. */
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

export type ActionMessage = { ok: boolean; text: string } | null;

/** Runs a save and remembers its outcome as a short message for <Message>. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<ActionMessage>(null);
  const run = async <T,>(fn: () => Promise<T>, done = 'Saved'): Promise<T | undefined> => {
    setBusy(true); setMsg(null);
    try {
      const result = await fn();
      setMsg({ ok: true, text: done });
      return result;
    } catch (e) {
      const err = e as AdminError;
      const fields = err.fields ? ` (${Object.keys(err.fields).join(', ')})` : '';
      setMsg({ ok: false, text: err.message + fields });
    } finally {
      setBusy(false);
    }
  };
  return { busy, msg, run, clear: () => setMsg(null) };
}
