import { Link } from 'react-router-dom';
import { useLang } from '../../i18n';
import { SceneFront } from '../../components/scene/SceneFront';
import './NotFoundPage.css';

export default function NotFoundPage() {
  const { t } = useLang();
  return (
    <div className="not-found under-header on-dark">
      <SceneFront className="not-found__picture" />
      <div className="wrap">
        <h1 className="not-found__title">{t.common.notFound}</h1>
        <p className="not-found__text">{t.common.notFoundText}</p>
        <Link to="/" className="btn btn-light">{t.common.goHome}</Link>
      </div>
    </div>
  );
}
