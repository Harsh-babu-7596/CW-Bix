import { SceneFront } from './SceneFront';
import './PageBanner.css';

/** Page title on a strip of the landscape, reaching up behind the header. */
export function PageBanner({ title }: { title: string }) {
  return (
    <div className="page-banner under-header on-dark">
      <SceneFront className="page-banner__picture" />
      <div className="wrap"><h1 className="page-banner__title">{title}</h1></div>
    </div>
  );
}
