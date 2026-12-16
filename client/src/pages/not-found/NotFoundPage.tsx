import { Link } from 'react-router-dom';
import { useLang } from '../../i18n';
import { PrinterArt } from '../../components/art/PrinterArt';
import './NotFoundPage.css';

export default function NotFoundPage() {
  const { t } = useLang();
  return (
    <div className="wrap not-found">
      <PrinterArt kind="laser" className="not-found__art" />
      <h1 className="not-found__title">{t.common.notFound}</h1>
      <p className="not-found__text">{t.common.notFoundText}</p>
      <Link to="/" className="btn btn-primary">{t.common.goHome}</Link>
    </div>
  );
}
