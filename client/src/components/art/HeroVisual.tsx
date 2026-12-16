import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLang } from '../../i18n';
import { DeskArt } from './DeskArt';
import './HeroVisual.css';

const Scene = lazy(() => import('../../three/Scene'));

const isPhone = () => matchMedia('(max-width: 767px)').matches;

/** 3D only where it will run well. Everyone else keeps the illustration. */
function canRun3D() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType ?? '')) return false;
  // Phones need to be stronger than laptops: they also pay in battery and mobile data.
  const min = isPhone() ? { memory: 6, cores: 6 } : { memory: 4, cores: 4 };
  if ((nav.deviceMemory ?? 8) < min.memory || (nav.hardwareConcurrency ?? 8) < min.cores) return false;
  // No test context here: creating one can freeze the page. If WebGL fails, Silent keeps the illustration.
  return 'WebGL2RenderingContext' in window;
}

class Silent extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function HeroVisual({ className = '' }: { className?: string }) {
  const { t } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!canRun3D()) return;
    // Wait until the page itself has finished, so the 3D code never delays the text or buttons.
    let timer = 0;
    const start = () => { timer = window.setTimeout(() => setLoad(true), 600); };
    // On phones it starts at the first touch or scroll, so opening the page stays light.
    const on = isPhone() ? ['pointerdown', 'scroll'] : document.readyState === 'complete' ? [] : ['load'];
    const once = () => { on.forEach((e) => removeEventListener(e, once)); start(); };
    if (on.length) on.forEach((e) => addEventListener(e, once, { passive: true })); else start();
    const seen = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    if (box.current) seen.observe(box.current);
    return () => { clearTimeout(timer); on.forEach((e) => removeEventListener(e, once)); seen.disconnect(); };
  }, []);

  return (
    <div ref={box} role="img" aria-label={t.hero.sceneAlt} className={`hero-visual ${className}`}>
      {/* The illustration fades out once the 3D scene has drawn its first frame. */}
      <DeskArt className={`hero-visual__art${ready ? ' is-hidden' : ''}`} />
      {load && (
        <Silent onFail={() => setReady(false)}>
          <Suspense fallback={null}>
            <div className={`hero-visual__scene${ready ? '' : ' is-hidden'}`}>
              <Scene active={active} onReady={() => setReady(true)} />
            </div>
          </Suspense>
        </Silent>
      )}
    </div>
  );
}
