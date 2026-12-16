import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Check, CircleCheck, Clock, Printer as PrintIcon } from 'lucide-react';
import { z } from 'zod';
import { business, centreIds, centres, formatPhone, waLink, type CentreId } from '../config/business';
import { devicesFor, serviceBySlug, servicesFor, type DeviceType } from '../config/services';
import { useLang } from '../i18n';
import { api, ApiError, errorKey, type AppointmentCreated, type Availability } from '../lib/api';
import { emailField, formatDate, formatTime, nameField, newRequestKey, phoneField, todayIST } from '../lib/util';
import { useLiveSite } from '../lib/live';
import { Field, ReachUs } from '../components/ui';
import { PrinterArt, ServiceArt } from '../components/Art';

const schema = z.object({
  centre: z.string().min(1, 'choose'),
  deviceType: z.string().min(1, 'choose'),
  brand: z.string().trim().min(1, 'required').max(60),
  model: z.string().trim().max(80), serialNumber: z.string().trim().max(80),
  service: z.string().min(1, 'choose'),
  problem: z.string().trim().min(5, 'problem').max(2000),
  warranty: z.enum(['unknown', 'yes', 'no']),
  date: z.string().min(1, 'choose'), time: z.string().min(1, 'choose'),
  name: nameField, phone: phoneField, email: emailField, notes: z.string().trim().max(1000),
  consent: z.literal(true, { error: 'consent' }),
});
type In = Omit<z.input<typeof schema>, 'consent'> & { consent: boolean };
type Out = z.output<typeof schema>;

const stepFields: FieldPath<In>[][] = [
  ['centre'], ['deviceType', 'brand', 'model', 'serialNumber', 'service', 'problem', 'warranty'], ['date', 'time'], ['name', 'phone', 'email', 'notes', 'consent'], [],
];
const isCentre = (v: string | null): v is CentreId => centreIds.includes(v as CentreId);

const choice = (on: boolean) => `min-h-12 rounded-xl border px-4 text-center font-semibold transition-colors ${on ? 'border-electric bg-electric text-white' : 'border-[#8391a8] bg-white hover:border-electric'}`;

function Choices({ label, options, value, onChange, error, className }: {
  label: string; options: [value: string, label: string][]; value: string; onChange: (v: string) => void; error?: string; className: string;
}) {
  const { t } = useLang();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className={className}>{options.map(([v, l]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)} className={choice(v === value)}>{l}</button>)}</div>
      {error && <p role="alert" className="mt-1.5 text-[0.95rem] text-danger">{t.errors[error]}</p>}
    </fieldset>
  );
}

function Slots({ centre, date, time, onPick, refresh }: { centre: CentreId; date: string; time: string; onPick: (t: string) => void; refresh: number }) {
  const { t } = useLang();
  const [state, setState] = useState<{ key: string; data?: Availability; failed?: boolean }>({ key: '' });
  const [attempt, setAttempt] = useState(0);
  const key = `${centre}|${date}|${attempt}|${refresh}`;
  useEffect(() => {
    if (!date) return;
    let live = true;
    api.availability(centre, date).then((data) => live && setState({ key, data }), () => live && setState({ key, failed: true }));
    return () => { live = false; };
  }, [centre, date, key]);

  if (!date) return <p className="text-muted">{t.booking.pickDate}</p>;
  if (state.key !== key) return <div role="status" aria-label={t.common.loading} className="grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton h-12" />)}</div>;
  if (state.failed) return (
    <div role="alert" className="space-y-4 rounded-2xl bg-[#fff3d6] p-5">
      <p className="text-lg font-semibold">{t.booking.offlineTitle}</p><p>{t.booking.offlineText}</p>
      <ReachUs centre={centre} message={t.wa.messages.appointment} />
      <button type="button" className="link min-h-11" onClick={() => setAttempt(attempt + 1)}>{t.common.retry}</button>
    </div>
  );
  const { closed, slots } = state.data!;
  if (closed) return <p role="status" className="rounded-2xl bg-mist p-5">{t.booking.closed}</p>;
  if (!slots.some((s) => s.available)) return <p role="status" className="rounded-2xl bg-mist p-5">{t.booking.noSlots}</p>;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {slots.map((s) => (
        <button type="button" key={s.time} disabled={!s.available} aria-pressed={s.time === time} onClick={() => onPick(s.time)}
          className={s.available ? choice(s.time === time).replace('px-4', 'px-1') : 'min-h-12 rounded-xl border border-dashed border-line bg-mist text-muted line-through'}>
          {formatTime(s.time)}{!s.available && <span className="sr-only"> ({t.booking.full})</span>}
        </button>
      ))}
    </div>
  );
}

function Confirmation({ result, data }: { result: AppointmentCreated; data: Out }) {
  const { t, tr, lang } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); heading.current?.focus(); }, []);
  const sure = result.status === 'confirmed', c = centres[data.centre as CentreId];
  const rows = [
    [t.booking.when, `${formatDate(result.date, lang)}, ${formatTime(result.time)}`],
    [t.booking.where, [tr(c.name), c.address ? tr(c.address) : t.contact.addressTbc].join('. ')],
    [t.booking.device, `${data.brand} ${data.model} (${t.booking.devices[data.deviceType]})`],
    [t.booking.service, tr(serviceBySlug(data.service)!.name)],
    [t.booking.contact, `${data.name}, ${formatPhone(`+91${data.phone}`)}`],
  ];
  return (
    <div className="wrap max-w-[50rem] py-14 md:py-20">
      {sure ? <CircleCheck size={56} className="text-electric" aria-hidden /> : <Clock size={56} className="text-electric" aria-hidden />}
      <h1 ref={heading} tabIndex={-1} className="mt-5 text-[clamp(2.1rem,4.5vw,3.4rem)] outline-none">{sure ? t.booking.confirmed : t.booking.requested}</h1>
      <p className="mt-4 text-lg">{sure ? t.booking.confirmedText : t.booking.requestedText}</p>
      <div className="mt-9 rounded-panel bg-[#dbe7ff] p-7">
        <p>{t.booking.reference}</p>
        <p className="text-[clamp(1.8rem,7vw,2.8rem)] leading-tight font-semibold [font-stretch:112%] select-all">{result.reference}</p>
        <p className="mt-2">{t.booking.keep}</p>
      </div>
      <dl className="mt-8">{rows.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-3.5 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      <div className="no-print mt-9 flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={() => window.print()}><PrintIcon size={18} />{t.booking.print}</button>
        <Link className="btn btn-line" to="/track-service" state={{ reference: result.reference, phone: data.phone }}>{t.booking.track}</Link>
        <a className="btn btn-line" href={waLink(`${t.wa.messages.appointment} (${result.reference})`)} target="_blank" rel="noreferrer">{t.services.ask}</a>
      </div>
    </div>
  );
}

export default function Booking() {
  const { t, tr, lang } = useLang();
  const [params] = useSearchParams();
  const fromPage = params.get('centre'), preset = isCentre(fromPage) ? fromPage : null;
  const presetService = preset && servicesFor(preset).find((s) => s.slug === params.get('service'));
  const [step, setStep] = useState(preset ? 1 : 0);
  const [done, setDone] = useState<{ result: AppointmentCreated; data: Out } | null>(null);
  const [failure, setFailure] = useState('');
  const [refresh, setRefresh] = useState(0);
  const requestKey = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(schema) as never, shouldFocusError: true,
    defaultValues: {
      centre: preset ?? '', brand: (preset && centres[preset].brand) ?? '', service: presetService ? presetService.slug : '',
      deviceType: presetService && (presetService.devices.length === 1 || preset !== 'computer-world') ? presetService.devices[0] : preset && preset !== 'computer-world' ? 'printer' : '',
      model: '', serialNumber: '', problem: '', warranty: 'unknown', date: '', time: '', name: '', phone: '', email: '', notes: '', consent: false,
    },
  });
  const { register, watch, setValue, trigger, handleSubmit, formState: { errors, isSubmitting } } = form;
  const v = watch();
  const centre = isCentre(v.centre) ? v.centre : null;
  // Services and centres the shop has switched off in the admin area are not offered.
  const live = useLiveSite();
  const offered = (c: CentreId, d?: DeviceType | '') =>
    servicesFor(c, d).filter((s) => !live || live.services.some((x) => x.slug === s.slug && x.centres.includes(c)));
  const openCentres = live ? centreIds.filter((id) => live.centres.some((c) => c.id === id)) : centreIds;
  const windowDays = live?.business.bookingWindowDays ?? business.bookingWindowDays;

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  const go = useCallback((to: number) => { moved.current = true; setFailure(''); setStep(to); }, []);
  const set = (name: FieldPath<In>, value: string) => setValue(name, value as never, { shouldValidate: Boolean(errors[name]) });

  const pickCentre = (id: CentreId) => {
    if (id !== v.centre) {
      set('centre', id); set('brand', centres[id].brand ?? ''); set('service', ''); set('date', ''); set('time', '');
      set('deviceType', id === 'computer-world' ? '' : 'printer');
    }
    go(1);
  };
  const pickDevice = (d: string) => {
    set('deviceType', d);
    if (centre && !offered(centre, d as DeviceType).some((s) => s.slug === v.service)) set('service', '');
  };
  const next = async () => { if (await trigger(stepFields[step], { shouldFocus: true })) go(step + 1); };

  const submit = handleSubmit(async (data) => {
    setFailure('');
    requestKey.current ||= newRequestKey();
    try {
      const result = await api.createAppointment({
        ...data, requestKey: requestKey.current, centre: data.centre as CentreId,
        model: data.model || undefined, serialNumber: data.serialNumber || undefined, email: data.email || undefined, notes: data.notes || undefined,
      });
      setDone({ result, data });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'slot_full') { set('time', ''); setRefresh((n) => n + 1); go(2); requestKey.current = ''; }
      // After a lost connection keep the key: the same booking is returned if it did go through.
      else if (!(e instanceof ApiError && e.code === 'offline')) requestKey.current = '';
      setFailure(errorKey(e, t.errors));
    }
  });

  if (done) return <Confirmation {...done} />;

  const days = step === 2 ? Array.from({ length: windowDays + 1 }, (_, i) => todayIST(i)) : [];
  const day = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { ...o, timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  const titles = [t.booking.centreQ, t.booking.deviceQ, t.booking.dateQ, t.booking.youQ, t.booking.reviewQ];

  const panels: ReactNode[] = [
    <div key="c" className="grid gap-4 md:grid-cols-3">
      {openCentres.map((id) => (
        <button type="button" key={id} onClick={() => pickCentre(id)} aria-pressed={v.centre === id}
          className={`flex flex-col overflow-hidden rounded-panel border-2 text-left transition-colors ${v.centre === id ? 'border-electric' : 'border-line hover:border-electric'}`}>
          <span className={`block p-5 ${id === 'epson' ? 'bg-epson' : id === 'hp' ? 'bg-graphite' : 'bg-[#dbe7ff]'}`}>{id === 'computer-world' ? <ServiceArt slug="computer-sales" className="h-28 w-full" /> : <PrinterArt kind={id === 'hp' ? 'laser' : 'ink'} className="h-28 w-full" />}</span>
          <span className="block p-5"><span className="block text-xl font-semibold">{tr(centres[id].name)}</span><span className="mt-1 block text-muted">{t.booking.centreText[id]}</span></span>
        </button>
      ))}
    </div>,

    <div key="d" className="space-y-7">
      <Choices label={t.booking.deviceType} value={v.deviceType} onChange={pickDevice} error={errors.deviceType?.message} className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        options={(centre ? devicesFor(centre) : []).map((d) => [d, t.booking.devices[d]])} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.booking.service} error={errors.service?.message}>
          <select {...register('service')}><option value="">{t.booking.choose}</option>{centre && offered(centre, v.deviceType as DeviceType | '').map((s) => <option key={s.slug} value={s.slug}>{tr(s.name)}</option>)}</select>
        </Field>
        <Field label={t.booking.brand} error={errors.brand?.message}><input {...register('brand')} readOnly={Boolean(centre && centres[centre].brand)} className="read-only:bg-mist" /></Field>
        <Field label={t.booking.model} optional><input {...register('model')} /></Field>
        <Field label={t.booking.serial} optional><input {...register('serialNumber')} autoComplete="off" /></Field>
      </div>
      <Field label={t.booking.problem} hint={t.booking.problemHint} error={errors.problem?.message}><textarea rows={4} {...register('problem')} /></Field>
      <Choices label={t.booking.warranty} value={v.warranty} onChange={(x) => set('warranty', x)} className="grid max-w-md grid-cols-3 gap-2" options={Object.entries(t.booking.warrantyOpts)} />
    </div>,

    <div key="t" className="space-y-8">
      <fieldset>
        <legend className="mb-2 font-semibold">{t.booking.date}</legend>
        <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-3">
          {days.map((d) => (
            <button type="button" key={d} aria-pressed={d === v.date} aria-label={formatDate(d, lang)} onClick={() => { set('date', d); set('time', ''); }}
              className={`${choice(d === v.date)} w-19 shrink-0 snap-start px-1 py-2.5 leading-tight`}>
              <span className="block text-sm font-medium">{day(d, { weekday: 'short' })}</span><span className="block text-2xl">{day(d, { day: 'numeric' })}</span><span className="block text-sm font-medium">{day(d, { month: 'short' })}</span>
            </button>
          ))}
        </div>
        {errors.date && <p role="alert" className="text-[0.95rem] text-danger">{t.errors.choose}</p>}
      </fieldset>
      <div aria-live="polite">
        <p className="mb-2 font-semibold">{t.booking.slots}{v.date && <span className="font-normal text-muted">: {formatDate(v.date, lang)}</span>}</p>
        {centre && <Slots centre={centre} date={v.date} time={v.time} refresh={refresh} onPick={(x) => set('time', x)} />}
        {errors.time && v.date && <p role="alert" className="mt-2 text-[0.95rem] text-danger">{t.errors.choose}</p>}
      </div>
    </div>,

    <div key="y" className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.booking.name} error={errors.name?.message}><input autoComplete="name" {...register('name')} /></Field>
        <Field label={t.booking.mobile} hint={t.booking.mobileHint} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
      </div>
      <Field label={t.booking.email} optional error={errors.email?.message}><input type="email" autoComplete="email" {...register('email')} /></Field>
      <Field label={t.booking.notes} optional><textarea rows={3} {...register('notes')} /></Field>
      <div>
        <label htmlFor="consent" className="flex min-h-11 items-start gap-3 py-2"><input id="consent" type="checkbox" className="mt-1 size-5 shrink-0 accent-electric" aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? 'consent-n' : undefined} {...register('consent')} />{t.booking.consent}</label>
        {errors.consent && <p id="consent-n" role="alert" className="text-[0.95rem] text-danger">{t.errors.consent}</p>}
      </div>
    </div>,

    <div key="r">
      {step === 4 && centre && ([
        [0, t.booking.where, tr(centres[centre].name)],
        [1, t.booking.device, `${v.brand} ${v.model} (${t.booking.devices[v.deviceType]})`],
        [1, t.booking.service, serviceBySlug(v.service) ? tr(serviceBySlug(v.service)!.name) : ''],
        [1, t.booking.problem, v.problem],
        [2, t.booking.when, v.date && v.time ? `${formatDate(v.date, lang)}, ${formatTime(v.time)}` : ''],
        [3, t.booking.contact, [v.name, v.phone, v.email].filter(Boolean).join(', ')],
      ] as [number, string, string][]).map(([to, k, val]) => (
        <div key={k} className="grid grid-cols-[1fr_auto] items-start gap-x-5 border-b border-line py-4 sm:grid-cols-[11rem_1fr_auto]">
          <span className="text-muted max-sm:col-start-1">{k}</span><span className="font-medium break-words whitespace-pre-wrap max-sm:col-start-1">{val}</span>
          <button type="button" onClick={() => go(to)} aria-label={`${t.booking.edit}: ${k}`} className="link min-h-11 max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 sm:-mt-2">{t.booking.edit}</button>
        </div>
      ))}
    </div>,
  ];

  return (
    <div className="wrap max-w-[60rem] py-10 md:py-16">
      <h1 className="text-[clamp(2rem,4.5vw,3.4rem)]">{t.booking.title}</h1>
      <ol className="mt-8 flex gap-2" aria-label={t.booking.stepOf.replace('{n}', String(step + 1))}>
        {t.booking.steps.map((label, i) => (
          <li key={label} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i >= step} onClick={() => go(i)} className="w-full text-left disabled:cursor-default" aria-label={label}>
              <span className="block h-1.5 overflow-hidden rounded-full bg-line"><motion.span className="block h-full origin-left bg-electric" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.35 }} /></span>
              <span className={`mt-2 hidden items-center gap-1.5 text-[0.95rem] sm:flex ${i === step ? 'font-semibold' : 'text-muted'}`}>{i < step && <Check size={16} className="text-electric" aria-hidden />}{label}</span>
            </button>
          </li>
        ))}
      </ol>
      <form onSubmit={(e) => { e.preventDefault(); if (step === 4) void submit(); else if (step > 0) void next(); }} noValidate className="mt-9">
        <p className="text-muted sm:hidden">{t.booking.stepOf.replace('{n}', String(step + 1))}</p>
        <h2 ref={heading} tabIndex={-1} className="mb-7 text-[clamp(1.6rem,3vw,2.2rem)] outline-none">{titles[step]}</h2>
        {failure && <div role="alert" className="mb-7 space-y-3 rounded-2xl bg-[#fff3d6] p-5"><p className="font-medium">{t.errors[failure]}</p>{failure !== 'slot_full' && <ReachUs centre={centre ?? undefined} message={t.wa.messages.appointment} />}</div>}
        <motion.div key={step} initial={moved.current ? { opacity: 0, x: 24 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28 }}>{panels[step]}</motion.div>
        {step > 0 && (
          <div className="mt-10 flex flex-col-reverse justify-between gap-3 border-t border-line pt-6 sm:flex-row">
            <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>{t.common.back}</button>
            <button type="submit" className="btn btn-primary sm:min-w-52" disabled={isSubmitting}>{step < 4 ? t.common.next : isSubmitting ? t.booking.submitting : t.booking.submit}</button>
          </div>
        )}
      </form>
    </div>
  );
}
