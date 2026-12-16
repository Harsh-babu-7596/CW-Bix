import { Link } from 'react-router-dom';
import { ShieldQuestion } from 'lucide-react';
import { bookingPath } from '../../config/business';
import { useLang } from '../../i18n';
import { Reveal } from '../../components/common/Reveal';
import type { BrandId } from './BrandPage';
import './BrandFaq.css';

/** Common questions (open and close without JavaScript), and a box about warranty. */
export function BrandFaq({ id }: { id: BrandId }) {
  const { t } = useLang();
  const b = t.brand[id];
  return (
    <section className={`band brand-faq brand-faq--${id}`}>
      <div className="wrap brand-faq__grid">
        <div>
          <h2>{t.brand.faqTitle}</h2>
          <div className="brand-faq__list">
            {b.faq.map(([question, answer]) => (
              <details key={question} className="faq-item">
                <summary className="faq-item__question">{question}<span aria-hidden className="faq-item__icon">+</span></summary>
                <p className="faq-item__answer">{answer}</p>
              </details>
            ))}
          </div>
        </div>
        <Reveal className="warranty-box">
          <ShieldQuestion size={38} strokeWidth={1.5} className="warranty-box__icon" aria-hidden />
          <h3 className="warranty-box__title">{t.brand.warrantyTitle}</h3>
          <p className="warranty-box__text">{b.warranty}</p>
          <Link to={bookingPath(id, 'warranty-enquiry')} className="link warranty-box__link">{t.nav.book}</Link>
        </Reveal>
      </div>
    </section>
  );
}
