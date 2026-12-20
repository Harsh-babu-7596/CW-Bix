import type { ReactNode } from 'react';
import { useLang } from '../../i18n';
import { usePointerEffects } from '../../lib/pointer';
import { Footer } from './Footer';
import { Header } from './Header';
import { SoundButton } from './SoundButton';
import { WhatsAppButton } from './WhatsAppButton';
import './Layout.css';

/** Frame around every public page: skip link, header, page content, footer, and the music and WhatsApp buttons. */
export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  usePointerEffects();
  return (
    <>
      <div className="skin"><a href="#main" className="btn btn-accent skip-link">{t.skip}</a></div>
      {import.meta.env.MODE === 'mock' && (
        <p role="region" aria-label="Preview notice" className="preview-notice no-print">
          Preview with test data. Bookings and enquiries made here are not saved or sent to the shop.
        </p>
      )}
      <Header />
      <main id="main" tabIndex={-1} className="site-main skin">{children}</main>
      <Footer />
      <SoundButton />
      <WhatsAppButton />
    </>
  );
}
