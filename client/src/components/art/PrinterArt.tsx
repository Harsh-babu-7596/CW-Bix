import { inkColours } from './palette';

/** Thin line drawing of a printer, in the text colour: an ink tank model or a laser model. Neither copies a real product. */
export function PrinterArt({ className, kind = 'ink' }: { className?: string; kind?: 'ink' | 'laser' }) {
  const ink = kind === 'ink', width = ink ? 128 : 168;
  return (
    <svg viewBox="0 0 320 250" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      {ink
        ? <><rect x="30" y="64" width="260" height="104" rx="14" /><path d="M30 80V58a14 14 0 0 1 14-14h232a14 14 0 0 1 14 14v22" /><rect x="48" y="56" width="52" height="12" rx="3" /></>
        : <><rect x="42" y="18" width="236" height="154" rx="16" /><path d="M42 74h236M76 18l12 22h144l12-22" /><rect x="196" y="50" width="44" height="13" rx="3" /><circle cx="258" cy="57" r="4" className="a-blink" /></>}
      {ink && inkColours.map((c, i) => (
        <g key={c}><rect x={233 + i * 13} y={108 + i * 5} width="9" height={38 - i * 5} rx="2" fill={c} stroke="none" /><rect x={233 + i * 13} y="100" width="9" height="46" rx="2" strokeWidth="1" /></g>
      ))}
      <rect x="60" y="112" width={ink ? 160 : 200} height="24" rx="5" />
      {/* The paper, clipped so that it comes out of the slot */}
      <svg x="76" y="124" width={width} height="112" viewBox={`0 0 ${width} 112`}>
        <g className="a-feed">
          <rect x="1" y="-4" width={width - 2} height="112" fill="currentColor" fillOpacity=".12" />
          {ink
            ? <><circle cx="38" cy="42" r="17" /><circle cx="60" cy="42" r="17" /><circle cx="49" cy="60" r="17" /><path d="M90 32h24M90 46h24M90 60h16M18 94h92" /></>
            : <path d="M18 24h70M18 46h132M18 60h132M18 74h132M18 88h84" />}
        </g>
      </svg>
    </svg>
  );
}
