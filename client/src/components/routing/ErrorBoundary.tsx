import { Component, type ReactNode } from 'react';
import { useLang } from '../../i18n';
import './routing.css';

function CrashMessage() {
  const { t } = useLang();
  return (
    <div className="wrap crash">
      <p className="crash__text">{t.common.crash}</p>
      <button className="btn btn-primary crash__reload" onClick={() => location.reload()}>{t.common.reload}</button>
    </div>
  );
}

/** If a page throws while rendering, show a reload button instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <CrashMessage /> : this.props.children; }
}
