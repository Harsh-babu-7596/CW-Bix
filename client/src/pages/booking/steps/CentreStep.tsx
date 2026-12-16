import { centres, type CentreId } from '../../../config/business';
import { useLang } from '../../../i18n';
import { PrinterArt } from '../../../components/art/PrinterArt';
import { ServiceArt } from '../../../components/art/ServiceArt';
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
              ? <ServiceArt slug="computer-sales" className="centre-option__art" />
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
