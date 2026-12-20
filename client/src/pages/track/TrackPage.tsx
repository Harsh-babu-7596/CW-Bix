import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLang } from '../../i18n';
import { api, errorKey, type OrderTracking, type Tracking } from '../../lib/api';
import { phoneField } from '../../lib/util';
import { Field } from '../../components/common/Field';
import { PageBanner } from '../../components/scene/PageBanner';
import { ReachUs } from '../../components/common/ReachUs';
import { OrderResult } from './OrderResult';
import { TrackResult } from './TrackResult';
import './TrackPage.css';

const schema = z.object({
  reference: z.string().transform((s) => s.trim().toUpperCase()).pipe(z.string().regex(/^CWS?-[A-Z0-9]{6,12}$/, 'reference')),
  phone: phoneField,
});
type Values = z.infer<typeof schema>;

/** Reference + mobile number in, repair or order status out. Coming from a confirmation pre-fills both. */
export default function TrackPage() {
  const { t } = useLang();
  const from = useLocation().state as Partial<Values> | null;
  const [data, setData] = useState<Tracking | null>(null);
  const [order, setOrder] = useState<OrderTracking | null>(null);
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { reference: from?.reference ?? '', phone: from?.phone ?? '' },
  });

  const search = handleSubmit(async (v) => {
    setFailure('');
    try {
      if (v.reference.startsWith('CWS-')) setOrder(await api.trackOrder(v.reference, v.phone));
      else setData(await api.track(v.reference, v.phone));
    } catch (e) { setFailure(errorKey(e, t.errors)); }
  });
  const startAgain = () => { setData(null); setOrder(null); reset({ reference: '', phone: '' }); };

  return (
    <>
    <PageBanner title={t.track.title} />
    <div className="wrap track">
      {data ? <TrackResult data={data} onReset={startAgain} /> : order ? <OrderResult order={order} onReset={startAgain} /> : (
        <form onSubmit={search} noValidate className="track-form">
          <p className="track-form__intro">{t.track.text}</p>
          <Field label={t.track.reference} hint={t.track.refHint} error={errors.reference?.message}>
            <input autoComplete="off" autoCapitalize="characters" className="track-form__reference" {...register('reference')} />
          </Field>
          <Field label={t.track.mobile} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
          {failure && (
            <div role="alert" className="track-form__failure">
              <p className="track-form__failure-text">{t.errors[failure]}</p>
              <ReachUs message={t.wa.messages.appointment} />
            </div>
          )}
          <button className="btn btn-accent track-form__submit" disabled={isSubmitting}>{isSubmitting ? t.track.searching : t.track.submit}</button>
        </form>
      )}
    </div>
    </>
  );
}
