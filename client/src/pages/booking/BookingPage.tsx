import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { business, centreIds, centres, type CentreId } from '../../config/business';
import { servicesFor, type DeviceType } from '../../config/services';
import { useLang } from '../../i18n';
import { api, ApiError, errorKey, type AppointmentCreated } from '../../lib/api';
import { useLiveSite } from '../../lib/live';
import { newRequestKey, todayIST } from '../../lib/util';
import { PageBanner } from '../../components/scene/PageBanner';
import { ReachUs } from '../../components/common/ReachUs';
import { Confirmation } from './Confirmation';
import { bookingSchema, isCentre, STEPS, stepFields, type BookingInput, type BookingValues } from './schema';
import { StepProgress } from './StepProgress';
import { CentreStep } from './steps/CentreStep';
import { DateTimeStep } from './steps/DateTimeStep';
import { DetailsStep } from './steps/DetailsStep';
import { DeviceStep } from './steps/DeviceStep';
import { ReviewStep } from './steps/ReviewStep';
import './BookingPage.css';

/**
 * Five-step booking form. Links from the Epson/HP pages and service cards pass ?centre= and ?service=,
 * which pre-fill the form and skip the first step.
 */
export default function BookingPage() {
  const { t } = useLang();
  const [params] = useSearchParams();
  const fromPage = params.get('centre'), preset = isCentre(fromPage) ? fromPage : null;
  const presetService = preset && servicesFor(preset).find((s) => s.slug === params.get('service'));
  const [step, setStep] = useState<number>(preset ? STEPS.device : STEPS.centre);
  const [done, setDone] = useState<{ result: AppointmentCreated; data: BookingValues } | null>(null);
  const [failure, setFailure] = useState('');
  const [refresh, setRefresh] = useState(0);
  // Same key on a retry means the same booking on the server, so a double tap cannot book twice.
  const requestKey = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const { register, watch, setValue, trigger, handleSubmit, formState: { errors, isSubmitting } } = useForm<BookingInput, unknown, BookingValues>({
    resolver: zodResolver(bookingSchema) as never,
    shouldFocusError: true,
    defaultValues: {
      centre: preset ?? '',
      brand: (preset && centres[preset].brand) ?? '',
      service: presetService ? presetService.slug : '',
      deviceType: presetService && (presetService.devices.length === 1 || preset !== 'computer-world')
        ? presetService.devices[0]
        : preset && preset !== 'computer-world' ? 'printer' : '',
      model: '', serialNumber: '', problem: '', warranty: 'unknown', date: '', time: '',
      name: '', phone: '', email: '', notes: '', consent: false,
    },
  });
  const v = watch();
  const centre = isCentre(v.centre) ? v.centre : null;

  // Services and centres the shop has switched off in the admin area are not offered.
  const live = useLiveSite();
  const offered = (c: CentreId, d?: DeviceType | '') =>
    servicesFor(c, d).filter((s) => !live || live.services.some((x) => x.slug === s.slug && x.centres.includes(c)));
  const openCentres = live ? centreIds.filter((id) => live.centres.some((c) => c.id === id)) : centreIds;
  const windowDays = live?.business.bookingWindowDays ?? business.bookingWindowDays;

  // On every step change, move focus to the new step's heading (for keyboard and screen reader users).
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  const go = useCallback((to: number) => { moved.current = true; setFailure(''); setStep(to); }, []);
  const set = (name: FieldPath<BookingInput>, value: string) => setValue(name, value as never, { shouldValidate: Boolean(errors[name]) });

  const pickCentre = (id: CentreId) => {
    if (id !== v.centre) {
      set('centre', id); set('brand', centres[id].brand ?? ''); set('service', ''); set('date', ''); set('time', '');
      set('deviceType', id === 'computer-world' ? '' : 'printer');
    }
    go(STEPS.device);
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
      if (e instanceof ApiError && e.code === 'slot_full') {
        // Someone else just took that time: back to the times, freshly loaded.
        set('time', ''); setRefresh((n) => n + 1); go(STEPS.time); requestKey.current = '';
      } else if (!(e instanceof ApiError && e.code === 'offline')) {
        requestKey.current = '';
      } // After a lost connection keep the key: the same booking is returned if it did go through.
      setFailure(errorKey(e, t.errors));
    }
  });

  if (done) return <Confirmation {...done} />;

  const titles = [t.booking.centreQ, t.booking.deviceQ, t.booking.dateQ, t.booking.youQ, t.booking.reviewQ];
  const days = step === STEPS.time ? Array.from({ length: windowDays + 1 }, (_, i) => todayIST(i)) : [];

  const panel = [
    <CentreStep key="centre" options={openCentres} selected={v.centre} onPick={pickCentre} />,
    <DeviceStep key="device" centre={centre} values={v} errors={errors} register={register}
      services={centre ? offered(centre, v.deviceType as DeviceType | '') : []} onDevice={pickDevice} onWarranty={(x) => set('warranty', x)} />,
    <DateTimeStep key="time" centre={centre} days={days} date={v.date} time={v.time} refresh={refresh}
      dateError={Boolean(errors.date)} timeError={Boolean(errors.time)}
      onDate={(d) => { set('date', d); set('time', ''); }} onTime={(x) => set('time', x)} />,
    <DetailsStep key="details" register={register} errors={errors} />,
    <div key="review">{step === STEPS.review && centre && <ReviewStep centre={centre} values={v} onEdit={go} />}</div>,
  ][step];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step === STEPS.review) void submit();
    else if (step > STEPS.centre) void next();
  };

  return (
    <>
    <PageBanner title={t.booking.title} />
    <div className="wrap booking">
      <StepProgress step={step} onGo={go} />
      <form onSubmit={onSubmit} noValidate className="booking__form">
        <p className="booking__step-count">{t.booking.stepOf.replace('{n}', String(step + 1))}</p>
        <h2 ref={heading} tabIndex={-1} className="booking__step-title">{titles[step]}</h2>
        {failure && (
          <div role="alert" className="booking__failure">
            <p className="booking__failure-text">{t.errors[failure]}</p>
            {failure !== 'slot_full' && <ReachUs centre={centre ?? undefined} message={t.wa.messages.appointment} />}
          </div>
        )}
        <motion.div key={step} initial={moved.current ? { opacity: 0, x: 16 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
          {panel}
        </motion.div>
        {step > STEPS.centre && (
          <div className="booking__nav">
            <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>{t.common.back}</button>
            <button type="submit" className="btn btn-accent booking__next" disabled={isSubmitting}>
              {step < STEPS.review ? t.common.next : isSubmitting ? t.booking.submitting : t.booking.submit}
            </button>
          </div>
        )}
      </form>
    </div>
    </>
  );
}
