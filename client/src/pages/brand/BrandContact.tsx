import { Link } from 'react-router-dom';
import { bookingPath, centres } from '../../config/business';
import { useLang } from '../../i18n';
import { Location } from '../../components/common/Location';
import type { BrandId } from './BrandPage';
import './BrandContact.css';

/** Address and hours, a booking button, and the note that this is not the brand's own website. */
export function BrandContact({ id }: { id: BrandId }) {
  const { t } = useLang();
  const epson = id === 'epson';
  return (
    <section className={`brand-contact brand-contact--${id} on-dark`}>
      <div className="wrap brand-contact__grid">
        <div>
          <h2>{t.brand.contactTitle}</h2>
          <Location id={id} className="brand-contact__location" />
        </div>
        <div className="brand-contact__side">
          <Link to={bookingPath(id)} className={`btn ${epson ? 'btn-light' : 'btn-primary'}`}>{t.brand[id].cta}</Link>
          <p className="brand-contact__independence">{t.brand.independence} {centres[id].brand}.</p>
        </div>
      </div>
    </section>
  );
}
