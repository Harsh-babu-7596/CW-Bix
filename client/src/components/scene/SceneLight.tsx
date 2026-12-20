import './SceneLight.css';

/**
 * Makes a picture of the landscape answer the visitor: light follows the mouse, and a click or tap sends out a ring.
 * Put it after the picture, inside an element with class="live-scene". lib/pointer.ts moves it.
 */
export function SceneLight() {
  return <div className="scene-light" aria-hidden="true" />;
}
