import { SceneFront } from './SceneFront';
import { SceneLight } from './SceneLight';
import './PageBanner.css';

/** Page title on a strip of the landscape, reaching up behind the header. */
export function PageBanner({ title }: { title: string }) {
  return (
    <div className="page-banner live-scene under-header on-dark">
      <SceneFront className="live-scene__picture page-banner__picture" />
      <SceneLight />
      <div className="wrap"><h1 className="page-banner__title">{title}</h1></div>
    </div>
  );
}
