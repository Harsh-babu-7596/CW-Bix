import { Link } from 'react-router-dom';
import { useLang } from '../i18n';
import { PrinterArt } from '../components/Art';

export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="wrap grid min-h-[70vh] content-center justify-items-center gap-5 py-16 text-center">
      <PrinterArt kind="laser" className="h-52" />
      <h1 className="text-[clamp(2rem,4vw,3rem)]">{t.common.notFound}</h1>
      <p className="text-muted">{t.common.notFoundText}</p>
      <Link to="/" className="btn btn-primary">{t.common.goHome}</Link>
    </div>
  );
}
