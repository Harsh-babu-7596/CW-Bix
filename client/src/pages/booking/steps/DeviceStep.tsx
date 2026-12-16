import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { centres, type CentreId } from '../../../config/business';
import { devicesFor, type DeviceType, type Service } from '../../../config/services';
import { useLang } from '../../../i18n';
import { Field } from '../../../components/common/Field';
import { Choices } from '../Choices';
import type { BookingInput } from '../schema';
import './DeviceStep.css';

/** Step 2: device, service, brand and model, the problem, and the warranty question. */
export function DeviceStep({ centre, values, errors, register, services, onDevice, onWarranty }: {
  centre: CentreId | null;
  values: BookingInput;
  errors: FieldErrors<BookingInput>;
  register: UseFormRegister<BookingInput>;
  /** Services offered at this centre for the chosen device (already filtered by what the admin has switched on). */
  services: Service[];
  onDevice: (device: string) => void;
  onWarranty: (answer: string) => void;
}) {
  const { t, tr } = useLang();
  // Epson and HP bookings are always for their own brand.
  const fixedBrand = Boolean(centre && centres[centre].brand);
  return (
    <div className="device-step">
      <Choices label={t.booking.deviceType} value={values.deviceType} onChange={onDevice} error={errors.deviceType?.message} layout="devices"
        options={(centre ? devicesFor(centre) : []).map((d: DeviceType) => [d, t.booking.devices[d]])} />
      <div className="device-step__grid">
        <Field label={t.booking.service} error={errors.service?.message}>
          <select {...register('service')}>
            <option value="">{t.booking.choose}</option>
            {services.map((s) => <option key={s.slug} value={s.slug}>{tr(s.name)}</option>)}
          </select>
        </Field>
        <Field label={t.booking.brand} error={errors.brand?.message}><input {...register('brand')} readOnly={fixedBrand} className="device-step__brand" /></Field>
        <Field label={t.booking.model} optional><input {...register('model')} /></Field>
        <Field label={t.booking.serial} optional><input {...register('serialNumber')} autoComplete="off" /></Field>
      </div>
      <Field label={t.booking.problem} hint={t.booking.problemHint} error={errors.problem?.message}><textarea rows={4} {...register('problem')} /></Field>
      <Choices label={t.booking.warranty} value={values.warranty} onChange={onWarranty} layout="three" options={Object.entries(t.booking.warrantyOpts)} />
    </div>
  );
}
