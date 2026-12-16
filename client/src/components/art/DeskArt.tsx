// Line-and-fill illustrations drawn for this site. Movement comes from the .a-* classes in styles/animations.css.
import { B, G, W, M, D, type ArtProps } from './palette';

/** Still version of the 3D scene: shown while it loads, and on phones or browsers that skip it. */
export function DeskArt({ className }: ArtProps) {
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
