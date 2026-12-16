import { cloneElement, useId, type ReactElement } from 'react';
import { useLang } from '../../i18n';
import './Field.css';

/**
 * Wraps one input, select or textarea with its label, hint and error, and connects them for screen readers.
 * `error` is a key into t.errors (zod messages in this project are those keys), so it follows the language.
 */
export function Field({ label, hint, error, optional, children }: {
  label: string; hint?: string; error?: string; optional?: boolean; children: ReactElement<Record<string, unknown>>;
}) {
  const { t } = useLang();
  const id = useId();
  const note = error ? t.errors[error] ?? t.errors.required : hint;
  return (
    <div>
      <label htmlFor={id} className="form-field__label">
        {label}{optional && <span className="form-field__optional"> ({t.common.optional})</span>}
      </label>
      {cloneElement(children, {
        id, 'aria-invalid': Boolean(error), 'aria-describedby': note ? `${id}-n` : undefined,
        className: `field ${children.props.className ?? ''}`,
      })}
      {note && <p id={`${id}-n`} role={error ? 'alert' : undefined} className={error ? 'form-field__error' : 'form-field__hint'}>{note}</p>}
    </div>
  );
}
