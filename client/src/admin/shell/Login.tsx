import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { post, type AdminError, type Session } from '../api';
import { LabeledField } from '../ui/LabeledField';
import './Login.css';

/** Sign-in form. The server sets an HTTP-only cookie; the CSRF token comes back in the response. */
export function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { onDone(await post<Session>('/login', { username: f.get('username'), password: f.get('password') })); }
    catch (err) { setError((err as AdminError).message); }
    finally { setBusy(false); }
  };
  return (
    <main className="login">
      <form onSubmit={submit} className="login__form">
        <h1 className="login__title">Computer World admin</h1>
        <LabeledField label="Username"><input name="username" autoComplete="username" required className="admin-input" /></LabeledField>
        <LabeledField label="Password"><input name="password" type="password" autoComplete="current-password" required className="admin-input" /></LabeledField>
        {error && <p role="alert" className="admin-error">{error}</p>}
        <button className="admin-btn admin-btn--primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="link login__back">Back to the website</Link>
      </form>
    </main>
  );
}
