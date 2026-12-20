import { useEffect } from 'react';
import { chime } from './ambient';

/**
 * Everything that follows the mouse or a tap, in one place: the light and drift of the landscape pictures (.live-scene,
 * see components/scene/SceneLight.css) and the ring around the mouse pointer. Nothing runs while the mouse is still.
 * Touch screens get only the rings on tap; visitors who ask for reduced motion get none of it.
 */
export function usePointerEffects() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const cursor = document.createElement('div');
    cursor.className = 'cursor-ring';
    cursor.setAttribute('aria-hidden', 'true');
    if (mouse) document.body.append(cursor);

    let x = 0, y = 0, cx = 0, cy = 0, px = 0, py = 0, frame = 0, started = false;
    let scene: HTMLElement | null = null;

    const step = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      let moving = Math.abs(x - cx) + Math.abs(y - cy) > 0.3;
      if (scene) {
        const box = scene.querySelector('.scene-light')?.getBoundingClientRect();
        if (box) {
          const tx = ((x - box.left) / box.width) * 2 - 1, ty = ((y - box.top) / box.height) * 2 - 1;
          px += (tx - px) * 0.07; py += (ty - py) * 0.07;
          scene.style.setProperty('--px', px.toFixed(3)); scene.style.setProperty('--py', py.toFixed(3));
          scene.style.setProperty('--mx', `${(cx - box.left).toFixed(1)}px`); scene.style.setProperty('--my', `${(cy - box.top).toFixed(1)}px`);
          moving ||= Math.abs(tx - px) + Math.abs(ty - py) > 0.005;
        }
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!started) { started = true; cx = x; cy = y; }
      const target = e.target as Element;
      const under = target.closest<HTMLElement>('.live-scene');
      if (under !== scene) {
        scene?.style.setProperty('--lit', '0');
        scene = under;
        px = Number(scene?.style.getPropertyValue('--px')) || 0; py = Number(scene?.style.getPropertyValue('--py')) || 0;
        scene?.style.setProperty('--lit', '1');
      }
      cursor.classList.add('is-visible');
      cursor.classList.toggle('is-over', Boolean(target.closest('a, button, summary, select, label')));
      frame ||= requestAnimationFrame(step);
    };
    const leave = () => { cursor.classList.remove('is-visible'); scene?.style.setProperty('--lit', '0'); scene = null; };
    const press = (e: MouseEvent) => {
      const target = e.target as Element;
      const light = target.closest('.live-scene')?.querySelector('.scene-light');
      if (!light || target.closest('a, button')) return;
      const box = light.getBoundingClientRect();
      const rings = [0, 1].map(() => {
        const ring = document.createElement('i');
        ring.className = 'scene-light__ring';
        ring.style.left = `${e.clientX - box.left}px`; ring.style.top = `${e.clientY - box.top}px`;
        return ring;
      });
      light.append(...rings);
      setTimeout(() => rings.forEach((r) => r.remove()), 1600);
      chime();
    };

    if (mouse) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave); }
    addEventListener('click', press);
    return () => {
      cancelAnimationFrame(frame); cursor.remove();
      removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); removeEventListener('click', press);
    };
  }, []);
}
