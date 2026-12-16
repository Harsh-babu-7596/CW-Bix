import { Clock, MapPin, Phone } from 'lucide-react';
import { business, centres, formatPhone, type CentreId } from '../../config/business';
import { useLang } from '../../i18n';
import './Location.css';

/** One branch: address, phone and hours, with a plain note where a detail is still missing. */
export function Location({ id, className = '' }: { id: CentreId; className?: string }) {
  const { t, tr } = useLang();
  const c = centres[id];
  const phone = c.phone ?? business.phone;
  return (
    <div className={className}>
      <h3>{tr(c.name)}</h3>
      <div className="location__details">
        <p className="location__row">
          <MapPin size={20} className="location__icon" />
          <span>{c.address ? tr(c.address) : t.contact.addressTbc}</span>
        </p>
        <p className="location__row">
          <Phone size={20} className="location__icon" />
          <a className="location__phone" href={`tel:${phone}`}>
            {formatPhone(phone)}
            {!c.phone && <span className="location__phone-note">{t.contact.phoneTbc}</span>}
          </a>
        </p>
        <p className="location__row">
          <Clock size={20} className="location__icon" />
          <span>{c.hours ? <>{tr(c.hours.days)}<br />{c.hours.time}</> : t.contact.hoursTbc}</span>
        </p>
      </div>
      {c.mapsUrl && <a href={c.mapsUrl} target="_blank" rel="noreferrer" className="location__directions">{t.common.directions}</a>}
    </div>
  );
}
