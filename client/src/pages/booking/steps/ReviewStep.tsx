import { centres, type CentreId } from '../../../config/business';
import { serviceBySlug } from '../../../config/services';
import { useLang } from '../../../i18n';
import { formatDate, formatTime } from '../../../lib/util';
import { STEPS, type BookingInput } from '../schema';
import './ReviewStep.css';

/** Step 5: everything entered so far, each row with an Edit link back to its step. */
export function ReviewStep({ centre, values: v, onEdit }: { centre: CentreId; values: BookingInput; onEdit: (step: number) => void }) {
  const { t, tr, lang } = useLang();
  const service = serviceBySlug(v.service);
  const rows: [step: number, label: string, value: string][] = [
    [STEPS.centre, t.booking.where, tr(centres[centre].name)],
    [STEPS.device, t.booking.device, `${v.brand} ${v.model} (${t.booking.devices[v.deviceType]})`],
    [STEPS.device, t.booking.service, service ? tr(service.name) : ''],
    [STEPS.device, t.booking.problem, v.problem],
    [STEPS.time, t.booking.when, v.date && v.time ? `${formatDate(v.date, lang)}, ${formatTime(v.time)}` : ''],
    [STEPS.details, t.booking.contact, [v.name, v.phone, v.email].filter(Boolean).join(', ')],
  ];
  return (
    <div>
      {rows.map(([step, label, value]) => (
        <div key={label} className="review-row">
          <span className="review-row__label">{label}</span>
          <span className="review-row__value">{value}</span>
          <button type="button" onClick={() => onEdit(step)} aria-label={`${t.booking.edit}: ${label}`} className="link review-row__edit">{t.booking.edit}</button>
        </div>
      ))}
    </div>
  );
}
