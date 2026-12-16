import type { ReactNode } from 'react';
import './ui.css';

/** White box with an optional heading and buttons on the right. */
export function Card({ title, children, actions, className = '' }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`admin-card ${className}`}>
      {(title || actions) && (
        <div className="admin-card__head">
          {title && <h2 className="admin-card__title">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
