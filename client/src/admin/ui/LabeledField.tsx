import type { ReactNode } from 'react';
import './ui.css';

/** A label above one control. Wrapping the control in the <label> connects them without ids. */
export function LabeledField({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`admin-field ${className}`}><span>{label}</span>{children}</label>;
}
