// Line-and-fill illustrations drawn for this site. Movement comes from the .a-* classes in styles/animations.css.
import type { ArtProps } from './palette';

/** Decorative circuit lines with a pulse travelling along them. */
export function Circuit({ className }: ArtProps) {
  const paths = ['M0 60H180l40 40H420l30-30H700', 'M0 180H90l60 60H360l50 50H800', 'M1200 40H960l-40 40H780l-50 50H600', 'M1200 230H1010l-60-60H850l-40 40H660', 'M0 330H260l40-40H520', 'M1200 350H900l-50-50H720'];
  return (
    <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" fill="none">
      {paths.map((d, i) => <g key={d}><path d={d} stroke="#6ea8ff" strokeOpacity=".16" strokeWidth="1.5" /><path d={d} stroke="#6ea8ff" strokeWidth="2" className="a-trace" style={{ animationDelay: `${-i * 0.9}s` }} /></g>)}
    </svg>
  );
}
