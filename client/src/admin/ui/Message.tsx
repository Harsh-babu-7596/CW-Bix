import type { ActionMessage } from '../lib/hooks';
import './ui.css';

/** Result of a save from useAction(): green when it worked, red (and announced) when it did not. */
export function Message({ msg }: { msg: ActionMessage }) {
  if (!msg) return null;
  return <p role={msg.ok ? 'status' : 'alert'} className={`admin-message ${msg.ok ? 'admin-message--ok' : 'admin-message--error'}`}>{msg.text}</p>;
}
