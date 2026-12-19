import { Monitor } from 'lucide-react';
import { centres, type CentreId } from '../../../config/business';
import { useLang } from '../../../i18n';
import { PrinterArt } from '../../../components/art/PrinterArt';
import './CentreStep.css';

/** Step 1: which of the three centres. Skipped when the visitor came from the Epson or HP page. */
export function CentreStep({ options, selected, onPick }: { options: CentreId[]; selected: string; onPick: (id: CentreId) => void }) {
  const { t, tr } = useLang();
  return (
    <div className="centre-options">
      {options.map((id) => (
        <button type="button" key={id} onClick={() => onPick(id)} aria-pressed={selected === id} className="centre-option">
          <span className={`centre-option__picture centre-option__picture--${id}`}>
            {id === 'computer-world'
              ? <Monitor strokeWidth={0.4} className="centre-option__art" aria-hidden />
              : <PrinterArt kind={id === 'hp' ? 'laser' : 'ink'} className="centre-option__art" />}
          </span>
          <span className="centre-option__text">
            <span className="centre-option__name">{tr(centres[id].name)}</span>
            <span className="centre-option__about">{t.booking.centreText[id]}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
