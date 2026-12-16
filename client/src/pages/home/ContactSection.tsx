import { useLang } from '../../i18n';
import { EnquiryForm } from '../../components/common/EnquiryForm';
import { Location } from '../../components/common/Location';
import './ContactSection.css';

/** Addresses of all three centres, and the enquiry form. `enquiry` pre-fills the form from a product. */
export function ContactSection({ enquiry }: { enquiry: string }) {
  const { t } = useLang();
  return (
    <section id="contact" className="home-contact on-dark">
      <div className="wrap">
        <h2>{t.contact.title}</h2>
        <div className="home-contact__grid">
          <div className="home-contact__locations">
            <Location id="computer-world" /><Location id="epson" /><Location id="hp" />
          </div>
          <div className="home-contact__form">
            {/* A new key resets the form when a different product is chosen. */}
            <EnquiryForm key={enquiry} topic={enquiry ? 'product' : 'general'} message={enquiry} />
          </div>
        </div>
      </div>
    </section>
  );
}
