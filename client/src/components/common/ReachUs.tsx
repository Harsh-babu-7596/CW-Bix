import { MessageCircle, Phone } from 'lucide-react';
import { business, centres, formatPhone, waLink, type CentreId } from '../../config/business';
import { useLang } from '../../i18n';
import './ReachUs.css';

/** Phone and WhatsApp buttons, offered wherever something online fails. */
export function ReachUs({ message, centre }: { message: string; centre?: CentreId }) {
  const { t } = useLang();
  const phone = (centre && centres[centre].phone) ?? business.phone;
  return (
    <div className="reach-us">
      <a className="btn btn-line reach-us__button" href={`tel:${phone}`}><Phone size={18} />{formatPhone(phone)}</a>
      <a className="btn btn-line reach-us__button" href={waLink(message)} target="_blank" rel="noreferrer"><MessageCircle size={18} />{t.common.whatsapp}</a>
    </div>
  );
}
