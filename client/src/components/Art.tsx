import type { ReactNode } from 'react';

// Line-and-fill illustrations drawn for this site. Movement comes from the .a-* classes in index.css.
const N = '#0a1630', B = '#1c64f2', G = '#6ea8ff', W = '#ffffff', M = '#d7dfeb', D = '#22262e';
type P = { className?: string };

/** Still version of the 3D scene: shown while it loads, and on phones or browsers that skip it. */
export function DeskArt({ className }: P) {
  return (
    <svg viewBox="0 0 640 520" className={className} aria-hidden="true">
      <g transform="translate(345 190)">
        <rect x="0" y="40" width="240" height="120" rx="16" fill="#eef2f8" /><rect x="0" y="18" width="240" height="38" rx="14" fill="#3a4252" />
        <rect x="18" y="32" width="46" height="10" rx="3" fill={G} /><rect x="22" y="92" width="150" height="26" rx="4" fill="#0b0f18" />
        {['#16a5dc', '#e0318c', '#f7cf24', '#151820'].map((c, i) => <rect key={c} x={186 + i * 12} y="86" width="8" height="38" rx="2" fill={c} />)}
        <svg x="34" y="106" width="126" height="84" viewBox="0 0 126 84"><g className="a-feed"><rect width="126" height="82" fill={W} /><path d="M14 18h60M14 34h98M14 48h98M14 62h70" stroke={M} strokeWidth="5" /></g></svg>
      </g>
      <g transform="translate(90 190)">
        <rect x="20" y="0" width="290" height="188" rx="12" fill="#c3cede" /><rect x="29" y="9" width="272" height="170" rx="5" fill={B} />
        <path d="M301 40h-50l-20 20h-40M301 80h-70l-20 20h-40M301 120h-90l-20 20h-40" stroke={G} strokeWidth="2" fill="none" opacity=".7" />
        <text x="50" y="86" fill={W} fontSize="27" fontWeight="600" fontFamily="inherit">Computer</text><text x="50" y="116" fill={W} fontSize="27" fontWeight="600" fontFamily="inherit">World</text>
        <path d="M20 190h290l42 62a8 8 0 0 1-7 12H-15a8 8 0 0 1-7-12z" fill="#aebbd0" /><path d="M36 200h258l22 34H14z" fill="#2a3142" /><path d="M128 242h74l6 14h-86z" fill="#93a2ba" />
      </g>
      <g transform="translate(60 60) rotate(-9)"><rect width="170" height="76" rx="9" fill={D} /><rect width="170" height="6" rx="3" fill={B} />{[46, 124].map((x) => <g key={x} transform={`translate(${x} 42)`}><circle r="28" fill="#39435a" stroke="#8fa0bd" strokeWidth="2" /><g className="a-spin">{[0, 60, 120].map((a) => <rect key={a} x="-24" y="-4" width="48" height="8" rx="3" fill="#6b7a98" transform={`rotate(${a})`} />)}</g></g>)}</g>
      <g transform="translate(300 45) rotate(14)"><rect width="88" height="88" rx="6" fill="#11408f" /><rect x="13" y="13" width="62" height="62" rx="7" fill="#c3cede" /></g>
      <g transform="translate(440 70) rotate(10)"><rect width="160" height="44" rx="3" fill="#11408f" />{[8, 38, 68, 98, 128].map((x) => <rect key={x} x={x} y="8" width="23" height="21" rx="2" fill={D} />)}<path d="M4 41h152" stroke="#e2b65a" strokeWidth="5" strokeDasharray="5 2" /></g>
    </svg>
  );
}

/** Decorative circuit lines with a pulse travelling along them. */
export function Circuit({ className }: P) {
  const paths = ['M0 60H180l40 40H420l30-30H700', 'M0 180H90l60 60H360l50 50H800', 'M1200 40H960l-40 40H780l-50 50H600', 'M1200 230H1010l-60-60H850l-40 40H660', 'M0 330H260l40-40H520', 'M1200 350H900l-50-50H720'];
  return (
    <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" fill="none">
      {paths.map((d, i) => <g key={d}><path d={d} stroke="#6ea8ff" strokeOpacity=".16" strokeWidth="1.5" /><path d={d} stroke="#6ea8ff" strokeWidth="2" className="a-trace" style={{ animationDelay: `${-i * 0.9}s` }} /></g>)}
    </svg>
  );
}

const frame = (kids: ReactNode, className?: string, box = '0 0 200 140') => <svg viewBox={box} className={className} aria-hidden="true" fill="none">{kids}</svg>;

export function ServiceArt({ slug, className }: P & { slug: string }) {
  switch (slug) {
    case 'computer-repair': return frame(<>
      <rect x="34" y="14" width="132" height="86" rx="7" fill={N} /><rect x="40" y="20" width="120" height="74" rx="3" fill="#1a326b" />
      <path d="M118 20l-16 24 14 10-22 18 6 22" stroke={W} strokeWidth="2" opacity=".85" /><rect x="40" y="24" width="120" height="3" fill={G} className="a-scan" />
      <path d="M22 106h156l10 14a4 4 0 0 1-4 6H16a4 4 0 0 1-4-6z" fill="#93a2ba" /></>, className);
    case 'computer-sales': return frame(<>
      <rect x="22" y="18" width="104" height="70" rx="6" fill={N} /><rect x="28" y="24" width="92" height="58" rx="2" fill={B} /><path d="M64 88h20l4 22H60z" fill="#93a2ba" /><rect x="46" y="108" width="56" height="6" rx="3" fill={N} />
      <rect x="138" y="26" width="40" height="88" rx="6" fill={D} /><circle cx="158" cy="44" r="6" stroke={G} strokeWidth="2.500" /><path d="M147 90h22M147 98h22" stroke="#6b7a98" strokeWidth="3" /></>, className);
    case 'printer-repair': return <PrinterArt className={className} />;
    case 'toner-refill': return frame(<>
      <path d="M62 8h76v16H62z" fill={N} />{[0, 1, 2].map((i) => <circle key={i} cx={80 + i * 20} cy="34" r="5" fill={B} className="a-drop" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <rect x="26" y="74" width="148" height="48" rx="8" fill={D} /><rect x="38" y="86" width="84" height="24" rx="4" fill={B} /><circle cx="148" cy="98" r="13" fill="#93a2ba" /><circle cx="148" cy="98" r="5" fill={D} /></>, className);
    case 'hardware-upgrade': return frame(<>
      <rect x="20" y="92" width="160" height="34" rx="5" fill={N} /><rect x="34" y="98" width="132" height="8" rx="2" fill="#e2b65a" />
      <g className="a-seat"><rect x="36" y="44" width="128" height="52" rx="4" fill={B} />{[44, 68, 92, 116, 140].map((x) => <rect key={x} x={x} y="54" width="17" height="22" rx="2" fill={N} />)}<path d="M40 92h120" stroke="#e2b65a" strokeWidth="6" strokeDasharray="5 2" /></g></>, className);
    case 'custom-pc': return frame(<>
      <rect x="52" y="8" width="96" height="122" rx="9" fill={D} /><rect x="60" y="16" width="80" height="106" rx="4" fill="#12234a" />
      {[46, 90].map((y) => <g key={y} transform={`translate(88 ${y})`}><circle r="19" stroke={G} strokeWidth="2.500" /><g className="a-spin">{[0, 60, 120].map((a) => <rect key={a} x="-15" y="-2.500" width="30" height="5" rx="2" fill={G} transform={`rotate(${a})`} />)}</g></g>)}
      <rect x="116" y="26" width="16" height="40" rx="2" fill={B} /><rect x="116" y="74" width="16" height="36" rx="2" fill="#6b7a98" /></>, className);
    case 'software-support': return frame(<>
      <rect x="20" y="16" width="160" height="108" rx="9" fill={N} /><path d="M20 36h160" stroke="#2b4278" strokeWidth="2" /><circle cx="32" cy="26" r="3" fill={G} /><circle cx="43" cy="26" r="3" fill="#6b7a98" />
      <path d="M34 54h64M34 70h92M34 86h48" stroke="#6b7a98" strokeWidth="5" strokeLinecap="round" /><path d="M112 54h30" stroke={G} strokeWidth="5" strokeLinecap="round" /><rect x="34" y="99" width="9" height="13" fill={W} className="a-blink" /></>, className);
    default: return frame(<>
      {[[40, 112], [100, 118], [160, 112]].map(([x, y], i) => <g key={x}><path d={`M100 52L${x} ${y}`} stroke="#93a2ba" strokeWidth="2.500" /><path d={`M100 52L${x} ${y}`} stroke={B} strokeWidth="3.500" strokeDasharray="10 70" className="a-trace" style={{ animationDelay: `${-i}s` }} /><rect x={x - 17} y={y - 10} width="34" height="22" rx="4" fill={N} /></g>)}
      <rect x="68" y="38" width="64" height="24" rx="6" fill={B} /><path d="M80 38V20M120 38V20" stroke={N} strokeWidth="4" strokeLinecap="round" /><circle cx="80" cy="50" r="2.500" fill={W} /><circle cx="90" cy="50" r="2.500" fill={W} className="a-blink" /></>, className);
  }
}

/** Two printers: an ink tank model and a laser model. Neither copies a real product. */
export function PrinterArt({ className, kind = 'ink' }: P & { kind?: 'ink' | 'laser' }) {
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
