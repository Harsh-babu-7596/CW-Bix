import { useState } from 'react';
import './Bars.css';

export interface Bar { label: string; value: number }

/** Rounds up to 1, 2 or 5 times a power of ten, so that the scale has clean numbers. */
function top(max: number) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 5, 10].map((n) => n * step).find((n) => n >= max)!;
}

/** Columns for one kind of number over time. Point at a column (or tab to it) for its value; the table holds them all. */
export function Bars({ title, unit, bars, every }: { title: string; unit: string; bars: Bar[]; /** Show every nth label below the columns */ every: number }) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(...bars.map((b) => b.value)), scale = top(most);
  const peak = most > 0 ? bars.findIndex((b) => b.value === most) : -1;
  const shown = at ?? peak;
  return (
    <figure className="bars">
      <figcaption className="bars__title">{title}</figcaption>
      <div className="bars__plot">
        {[1, 0.5, 0].map((f) => <span key={f} className="bars__line" style={{ bottom: `${f * 100}%` }}><span className="bars__tick">{scale * f}</span></span>)}
        <div className="bars__columns" onPointerLeave={() => setAt(null)}>
          {bars.map((b, i) => (
            <button type="button" key={b.label} aria-label={`${b.label}: ${b.value} ${unit}`} className="bars__slot"
              onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
              <span className={`bars__bar${i === at ? ' is-on' : ''}`} style={{ height: `${(b.value / scale) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div className="bars__labels" aria-hidden>{bars.map((b, i) => <span key={b.label}>{(bars.length - 1 - i) % every === 0 ? b.label : ''}</span>)}</div>
      <p className="bars__readout">{shown < 0 ? `No ${unit} in this time` : <><strong>{bars[shown].value} {unit}</strong> · {bars[shown].label}{at === null && ' (highest)'}</>}</p>
      <details className="bars__table">
        <summary>Show as table</summary>
        <table><tbody>{bars.map((b) => <tr key={b.label}><th scope="row">{b.label}</th><td>{b.value}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
