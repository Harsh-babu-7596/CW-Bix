import type { ReactNode } from 'react';
import { useLang } from '../../i18n';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppButton } from './WhatsAppButton';
import './Layout.css';

/** Frame around every public page: skip link, header, page content, footer and the WhatsApp button. */
export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  return (
    <>
      <a href="#main" className="skin btn btn-accent skip-link">{t.skip}</a>
      {import.meta.env.MODE === 'mock' && (
        <p role="region" aria-label="Preview notice" className="preview-notice no-print">
          Preview with test data. Bookings and enquiries made here are not saved or sent to the shop.
        </p>
      )}
      <Header />
      <main id="main" tabIndex={-1} className="site-main skin">{children}</main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
