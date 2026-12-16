import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useLang } from '../../i18n';
import './StepProgress.css';

/** Bars across the top of the form. Finished steps can be clicked to go back to them. */
export function StepProgress({ step, onGo }: { step: number; onGo: (step: number) => void }) {
  const { t } = useLang();
  return (
    <ol className="step-progress" aria-label={t.booking.stepOf.replace('{n}', String(step + 1))}>
      {t.booking.steps.map((label, i) => (
        <li key={label} className="step-progress__item" aria-current={i === step ? 'step' : undefined}>
          <button type="button" disabled={i >= step} onClick={() => onGo(i)} className="step-progress__button" aria-label={label}>
            <span className="step-progress__bar">
              <motion.span className="step-progress__fill" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.35 }} />
            </span>
            <span className={`step-progress__label${i === step ? ' is-current' : ''}`}>
              {i < step && <Check size={16} className="step-progress__check" aria-hidden />}{label}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
