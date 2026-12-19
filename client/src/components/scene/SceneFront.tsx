import tallFront from './tall-front.webp';
import wideFront from './wide-front.webp';

/** Phones and upright tablets get a narrower view, drawn separately so that the mountain stays in the picture. */
export const UPRIGHT = '(max-aspect-ratio: 4/5)';

/** The circuit-board landscape: mountain, lake and the board in front of it. Decorative; crop it with object-position. */
export function SceneFront({ className, lazy }: { className: string; lazy?: boolean }) {
  return (
    <picture>
      <source media={UPRIGHT} srcSet={tallFront} />
      <img src={wideFront} alt="" className={className} loading={lazy ? 'lazy' : undefined} />
    </picture>
  );
}
