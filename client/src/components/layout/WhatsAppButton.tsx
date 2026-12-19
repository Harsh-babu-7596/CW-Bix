import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X } from 'lucide-react';
import { waLink } from '../../config/business';
import { useLang } from '../../i18n';
import './WhatsAppButton.css';

/** Which ready-made WhatsApp message fits the page you are on; it is listed first. */
function topicFor(pathname: string) {
  if (pathname.startsWith('/epson')) return 'epson';
  if (pathname.startsWith('/hp')) return 'hp';
  if (/book|track/.test(pathname)) return 'appointment';
  return 'general';
}

/** Floating green button that opens a short list of pre-written WhatsApp messages. */
export function WhatsAppButton() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  // Close when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
  }, [open]);

  const first = topicFor(pathname);
  const topics = [first, ...Object.keys(t.wa.labels).filter((k) => k !== first)];

  return (
    <div ref={box} className="whatsapp skin no-print">
      <AnimatePresence>
        {open && (
          <motion.div id="wa-menu" className="whatsapp__menu"
            initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }} transition={{ duration: 0.16 }}>
            <p className="whatsapp__title">{t.wa.title}</p>
            {topics.map((k) => <a key={k} href={waLink(t.wa.messages[k])} target="_blank" rel="noreferrer" className="whatsapp__option">{t.wa.labels[k]}</a>)}
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="wa-menu" aria-label={t.wa.open} className="whatsapp__button">
        {open ? <X size={26} /> : <MessageCircle size={28} />}
      </button>
    </div>
  );
}
