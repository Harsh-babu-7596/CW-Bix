import { useEffect, useRef, type ReactNode } from 'react';
import { SceneFront, UPRIGHT } from '../../components/scene/SceneFront';
import { SceneLight } from '../../components/scene/SceneLight';
import tallBack from '../../components/scene/tall-back.webp';
import wideBack from '../../components/scene/wide-back.webp';
import './Scene.css';

/**
 * The landscape behind the first part of the home page: a circuit board shaped into a mountain, a plain and a lake.
 * The pictures are very tall: the top looks at the sky, the bottom straight down at the board. Scrolling through the
 * content slides them up, which looks like a camera tilting down; the background moves a little slower, for depth.
 * They are made by scripts/scene/render.mjs.
 */
export function Scene({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene = ref.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const room = scene.offsetHeight - innerHeight;
      const travel = room > 0 ? Math.min(1, Math.max(0, -scene.getBoundingClientRect().top / room)) : 0;
      scene.style.setProperty('--travel', travel.toFixed(4));
    };
    const request = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', request); removeEventListener('resize', request); };
  }, []);

  return (
    <div ref={ref} className="scene live-scene under-header on-dark">
      <div className="scene__track" aria-hidden="true"><div className="scene__view">
        <picture>
          <source media={UPRIGHT} srcSet={tallBack} />
          <img src={wideBack} alt="" className="scene__layer scene__layer--back" />
        </picture>
        <SceneFront className="scene__layer scene__layer--front" />
        <div className="scene__shade" />
        <SceneLight />
      </div></div>
      {children}
    </div>
  );
}
