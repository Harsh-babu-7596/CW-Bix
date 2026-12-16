import { STATUS_LABELS } from '../lib/format';
import './ui.css';

/** Coloured status pill. Colours per status are in ui.css. */
export function Badge({ status }: { status: string }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABELS[status] ?? status}</span>;
}
