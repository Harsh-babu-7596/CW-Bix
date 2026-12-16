// Line-and-fill illustrations drawn for this site. Movement comes from the .a-* classes in styles/animations.css.
import type { ReactNode } from 'react';
import { PrinterArt } from './PrinterArt';
import { N, B, G, W, D, type ArtProps } from './palette';

const frame = (kids: ReactNode, className?: string, box = '0 0 200 140') => <svg viewBox={box} className={className} aria-hidden="true" fill="none">{kids}</svg>;

export function ServiceArt({ slug, className }: ArtProps & { slug: string }) {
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
