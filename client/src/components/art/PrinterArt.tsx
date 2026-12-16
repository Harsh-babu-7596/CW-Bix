// Line-and-fill illustrations drawn for this site. Movement comes from the .a-* classes in styles/animations.css.
import { G, W, M, D, type ArtProps } from './palette';

/** Two printers: an ink tank model and a laser model. Neither copies a real product. */
export function PrinterArt({ className, kind = 'ink' }: ArtProps & { kind?: 'ink' | 'laser' }) {
  const ink = kind === 'ink';
  return (
    <svg viewBox="0 0 320 250" className={className} aria-hidden="true" fill="none">
      {ink
        ? <><rect x="30" y="64" width="260" height="104" rx="16" fill="#f4f7fc" /><rect x="30" y="44" width="260" height="38" rx="14" fill={D} /></>
        : <><rect x="42" y="18" width="236" height="154" rx="18" fill="#f4f7fc" /><path d="M42 74h236" stroke={M} strokeWidth="2" /><path d="M76 18h168l-12 22H88z" fill={D} /></>}
      <rect x={ink ? 48 : 196} y={ink ? 56 : 50} width="52" height="14" rx="3" fill={G} />
      {ink ? ['#16a5dc', '#e0318c', '#f7cf24', '#151820'].map((c, i) => <g key={c}><rect x={234 + i * 13} y="100" width="9" height="46" rx="2" fill={M} /><rect x={234 + i * 13} y={108 + i * 5} width="9" height={38 - i * 5} rx="2" fill={c} /></g>)
        : <circle cx="258" cy="57" r="5" fill="#37b26c" className="a-blink" />}
      <rect x="60" y="112" width={ink ? 160 : 200} height="26" rx="5" fill="#0b0f18" />
      <svg x="76" y="124" width={ink ? 128 : 168} height="112" viewBox={`0 0 ${ink ? 128 : 168} 112`}>
        <g className="a-feed">
          <rect width="100%" height="108" fill={W} stroke={M} />
          {ink ? <><circle cx="38" cy="44" r="20" fill="#16a5dc" opacity=".85" /><circle cx="62" cy="44" r="20" fill="#e0318c" opacity=".75" /><circle cx="50" cy="63" r="20" fill="#f7cf24" opacity=".8" /><path d="M92 32h24M92 46h24M92 60h16M18 94h92" stroke={M} strokeWidth="5" /></>
            : <><path d="M18 24h70" stroke={D} strokeWidth="8" /><path d="M18 46h132M18 60h132M18 74h132M18 88h84" stroke="#93a2ba" strokeWidth="5" /></>}
        </g>
      </svg>
      {!ink && <path d="M42 172h236" stroke={M} strokeWidth="2" />}
    </svg>
  );
}
