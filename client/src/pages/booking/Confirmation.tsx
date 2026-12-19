import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Clock, Printer } from 'lucide-react';
import { centres, formatPhone, waLink, type CentreId } from '../../config/business';
import { serviceBySlug } from '../../config/services';
import { useLang } from '../../i18n';
import type { AppointmentCreated } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/util';
import type { BookingValues } from './schema';
import './Confirmation.css';

/** Shown after the server has saved the booking: the reference, a summary, and print / track / WhatsApp. */
export function Confirmation({ result, data }: { result: AppointmentCreated; data: BookingValues }) {
  const { t, tr, lang } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); heading.current?.focus(); }, []);

  // "confirmed" when the shop confirms online bookings automatically, otherwise "requested".
  const confirmed = result.status === 'confirmed';
  const c = centres[data.centre as CentreId];
  const rows = [
    [t.booking.when, `${formatDate(result.date, lang)}, ${formatTime(result.time)}`],
    [t.booking.where, [tr(c.name), c.address ? tr(c.address) : t.contact.addressTbc].join('. ')],
    [t.booking.device, `${data.brand} ${data.model} (${t.booking.devices[data.deviceType]})`],
    [t.booking.service, tr(serviceBySlug(data.service)!.name)],
    [t.booking.contact, `${data.name}, ${formatPhone(`+91${data.phone}`)}`],
  ];
  const Icon = confirmed ? CircleCheck : Clock;

  return (
    <div className="wrap confirmation">
      <Icon size={56} className="confirmation__icon" aria-hidden />
      <h1 ref={heading} tabIndex={-1} className="confirmation__title">{confirmed ? t.booking.confirmed : t.booking.requested}</h1>
      <p className="confirmation__text">{confirmed ? t.booking.confirmedText : t.booking.requestedText}</p>
      <div className="confirmation__reference-box">
        <p>{t.booking.reference}</p>
        <p className="confirmation__reference">{result.reference}</p>
        <p className="confirmation__keep">{t.booking.keep}</p>
      </div>
      <dl className="confirmation__summary">
        {rows.map(([label, value]) => (
          <div key={label} className="confirmation__row"><dt className="confirmation__label">{label}</dt><dd className="confirmation__value">{value}</dd></div>
        ))}
      </dl>
      <div className="confirmation__actions no-print">
        <button className="btn btn-primary" onClick={() => window.print()}><Printer size={18} aria-hidden />{t.booking.print}</button>
        <Link className="btn btn-line" to="/track-service" state={{ reference: result.reference, phone: data.phone }}>{t.booking.track}</Link>
        <a className="btn btn-line" href={waLink(`${t.wa.messages.appointment} (${result.reference})`)} target="_blank" rel="noreferrer">{t.services.ask}</a>
      </div>
    </div>
  );
}
