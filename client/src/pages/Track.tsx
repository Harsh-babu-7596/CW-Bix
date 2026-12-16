import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check } from 'lucide-react';
import { centres } from '../config/business';
import { serviceBySlug } from '../config/services';
import { useLang } from '../i18n';
import { api, errorKey, statuses, type Status, type Tracking } from '../lib/api';
import { formatDate, formatDateTime, formatTime, phoneField } from '../lib/util';
import { Field, ReachUs } from '../components/ui';

const schema = z.object({
  reference: z.string().transform((s) => s.trim().toUpperCase()).pipe(z.string().regex(/^CW-[A-Z0-9]{6,12}$/, 'reference')),
  phone: phoneField,
});
type Values = z.infer<typeof schema>;

function Result({ data, onReset }: { data: Tracking; onReset: () => void }) {
  const { t, tr, lang } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const at = statuses.indexOf(data.status), cancelled = data.status === 'cancelled';
  const seen = new Set<Status>(data.updates.map((u) => u.status));
  // The two waiting stages only appear if this repair actually went through them.
  const line = statuses.filter((s) => s !== 'cancelled' && (!s.startsWith('awaiting') || s === data.status || seen.has(s)));
  const service = serviceBySlug(data.service);
  return (
    <div className="mt-12">
      <p className="text-muted">{t.track.current}</p>
      <h2 ref={heading} tabIndex={-1} className="mt-1 outline-none">{t.track.statuses[data.status]}</h2>
      <p className="mt-4 text-lg">{data.reference}: {data.brand} {t.booking.devices[data.deviceType]}{service && `, ${tr(service.name)}`}</p>
      <p className="text-muted">{tr(centres[data.centre].name)}, {formatDate(data.date, lang)}, {formatTime(data.time)}</p>
      {data.estimatedCost != null && <p className="mt-3 text-lg font-semibold">{t.track.estimate}: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(data.estimatedCost)}</p>}
      <div className="mt-10 grid gap-12 md:grid-cols-2">
        {cancelled ? <div className="space-y-4"><p>{t.track.cancelled}</p><ReachUs centre={data.centre} message={`${t.wa.messages.appointment} (${data.reference})`} /></div> : (
          <ol>
            {line.map((s, i) => {
              const passed = statuses.indexOf(s) < at || data.status === 'completed', now = s === data.status;
              return (
                <li key={s} aria-current={now ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < line.length - 1 && <i aria-hidden className={`absolute top-8 bottom-0 left-[0.95rem] w-0.5 ${passed && !now ? 'bg-electric' : 'bg-line'}`} />}
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${passed ? 'bg-electric text-white' : now ? 'border-[3px] border-electric' : 'border-2 border-line'}`}>{passed && <Check size={17} />}</span>
                  <span className={now ? 'text-lg font-semibold' : passed ? '' : 'text-muted'}>{t.track.statuses[s]}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div>
          <h3>{t.track.history}</h3>
          <ul className="mt-3">{[...data.updates].reverse().map((u, i) => <li key={i} className="border-t border-line py-3.5"><p className="font-medium">{t.track.statuses[u.status]}</p>{u.note && <p>{u.note}</p>}<p className="text-[0.95rem] text-muted">{formatDateTime(u.at, lang)}</p></li>)}</ul>
        </div>
      </div>
      <button className="btn btn-line mt-10" onClick={onReset}>{t.track.again}</button>
    </div>
  );
}

export default function Track() {
  const { t } = useLang();
  const from = useLocation().state as Partial<Values> | null;
  const [data, setData] = useState<Tracking | null>(null);
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { reference: from?.reference ?? '', phone: from?.phone ?? '' },
  });
  const search = handleSubmit(async (v) => {
    setFailure('');
    try { setData(await api.track(v.reference, v.phone)); } catch (e) { setFailure(errorKey(e, t.errors)); }
  });
  return (
    <div className="wrap min-h-[70vh] max-w-[60rem] py-10 md:py-16">
      <h1 className="text-[clamp(2rem,4.5vw,3.4rem)]">{t.track.title}</h1>
      {data ? <Result data={data} onReset={() => { setData(null); reset({ reference: '', phone: '' }); }} /> : (
        <form onSubmit={search} noValidate className="mt-4 max-w-xl space-y-5">
          <p className="mb-8 text-lg text-muted">{t.track.text}</p>
          <Field label={t.track.reference} hint={t.track.refHint} error={errors.reference?.message}><input autoComplete="off" autoCapitalize="characters" className="uppercase" {...register('reference')} /></Field>
          <Field label={t.track.mobile} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
          {failure && <div role="alert" className="space-y-3 rounded-2xl bg-[#fff3d6] p-5"><p className="font-medium">{t.errors[failure]}</p><ReachUs message={t.wa.messages.appointment} /></div>}
          <button className="btn btn-primary w-full sm:w-auto" disabled={isSubmitting}>{isSubmitting ? t.track.searching : t.track.submit}</button>
        </form>
      )}
    </div>
  );
}
