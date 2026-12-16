import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Wrench } from 'lucide-react';
import { useLang } from '../../i18n';
import './ProcessSection.css';

/** Numbered repair steps. The blue line fills in as you scroll (down on phones, across on desktop). */
export function ProcessSection() {
  const { t } = useLang();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 55%'] });
  const grow = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <section className="band process">
      <div className="wrap">
        <h2>{t.process.title}</h2>
        <ol ref={ref} className="process__steps">
          <li aria-hidden className="process__track">
            <motion.i className="process__fill process__fill--down" style={{ scaleY: grow }} />
            <motion.i className="process__fill process__fill--across" style={{ scaleX: grow }} />
          </li>
          {t.process.steps.map(([title, text], i) => (
            <li key={title} className="process__step">
              <span className="process__number">{i + 1}</span>
              <h3>{title}</h3>
              <p className="process__text">{text}</p>
            </li>
          ))}
        </ol>
        <Link to="/book-appointment" className="btn btn-primary process__cta"><Wrench size={18} />{t.nav.book}</Link>
      </div>
    </section>
  );
}
