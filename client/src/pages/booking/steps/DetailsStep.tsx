import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useLang } from '../../../i18n';
import { Field } from '../../../components/common/Field';
import type { BookingInput } from '../schema';
import './DetailsStep.css';

/** Step 4: name, mobile, optional email and notes, and consent to be contacted. */
export function DetailsStep({ register, errors }: { register: UseFormRegister<BookingInput>; errors: FieldErrors<BookingInput> }) {
  const { t } = useLang();
  return (
    <div className="details-step">
      <div className="details-step__grid">
        <Field label={t.booking.name} error={errors.name?.message}><input autoComplete="name" {...register('name')} /></Field>
        <Field label={t.booking.mobile} hint={t.booking.mobileHint} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
      </div>
      <Field label={t.booking.email} optional error={errors.email?.message}><input type="email" autoComplete="email" {...register('email')} /></Field>
      <Field label={t.booking.notes} optional><textarea rows={3} {...register('notes')} /></Field>
      <div>
        <label htmlFor="consent" className="consent">
          <input id="consent" type="checkbox" className="consent__box" aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? 'consent-n' : undefined} {...register('consent')} />
          {t.booking.consent}
        </label>
        {errors.consent && <p id="consent-n" role="alert" className="consent__error">{t.errors.consent}</p>}
      </div>
    </div>
  );
}
