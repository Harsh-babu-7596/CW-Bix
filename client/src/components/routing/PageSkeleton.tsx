import { useLang } from '../../i18n';
import './routing.css';

/** Grey placeholder shown while a page's code downloads. */
export function PageSkeleton() {
  const { t } = useLang();
  return (
    <div className="wrap page-skeleton" role="status" aria-label={t.common.loading}>
      <div className="skeleton page-skeleton__title" />
      <div className="skeleton page-skeleton__line" />
      <div className="skeleton page-skeleton__block" />
    </div>
  );
}
