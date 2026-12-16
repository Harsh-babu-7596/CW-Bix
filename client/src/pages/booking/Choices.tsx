import { useLang } from '../../i18n';
import './Choices.css';

/** A row of toggle buttons that works like radio buttons (device type, warranty). */
export function Choices({ label, options, value, onChange, error, layout }: {
  label: string;
  options: [value: string, label: string][];
  value: string;
  onChange: (v: string) => void;
  error?: string;
  /** 'devices': 2 columns, 4 on wider screens. 'three': 3 equal columns. */
  layout: 'devices' | 'three';
}) {
  const { t } = useLang();
  return (
    <fieldset>
      <legend className="choices__legend">{label}</legend>
      <div className={`choices choices--${layout}`}>
        {options.map(([v, l]) => (
          <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)} className="choice">{l}</button>
        ))}
      </div>
      {error && <p role="alert" className="choices__error">{t.errors[error]}</p>}
    </fieldset>
  );
}
