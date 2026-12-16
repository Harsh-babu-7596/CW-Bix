import type { FormEvent } from 'react';
import { get, patch, post } from '../api';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { LabeledField } from '../ui/LabeledField';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import './Settings.css';

type SettingsData = Record<string, string>;

/** [setting key, label, input type]. The server accepts only these keys. */
const BUSINESS_FIELDS: [string, string, string][] = [
  ['business_name', 'Business name', 'text'],
  ['phone', 'Phone (with +91)', 'text'],
  ['whatsapp', 'WhatsApp number (digits, with 91)', 'text'],
  ['email', 'Email', 'email'],
  ['facebook_url', 'Facebook page (https)', 'url'],
  ['instagram_url', 'Instagram (https)', 'url'],
  ['youtube_url', 'YouTube (https)', 'url'],
  ['booking_window_days', 'Days ahead customers can book', 'number'],
  ['min_notice_minutes', 'Minimum notice for online booking (minutes)', 'number'],
];

/** Business details and booking rules, and changing your own password. */
export function Settings() {
  const { data, error, reload } = useLoad(() => get<SettingsData>('/settings'), []);
  const s = useAction(), pw = useAction();
  if (!data) return <Loading error={error} />;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (await s.run(() => patch('/settings', { ...f, auto_confirm: f.auto_confirm === 'on' }))) reload();
  };
  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, fd = new FormData(f);
    if (fd.get('next') !== fd.get('again')) return pw.run(() => Promise.reject(new Error('The new passwords do not match')));
    if (await pw.run(() => post('/password', { current: fd.get('current'), next: fd.get('next') }), 'Password changed. Other devices were signed out.')) f.reset();
  };

  return (
    <div className="admin-page">
      <h1 className="admin-page__title">Settings</h1>
      <Card title="Business and booking">
        <form onSubmit={save} className="admin-form admin-form--2">
          {BUSINESS_FIELDS.map(([key, label, type]) => (
            <LabeledField key={key} label={label}><input name={key} type={type} defaultValue={data[key]} className="admin-input" /></LabeledField>
          ))}
          <label className="admin-check admin-span-all">
            <input type="checkbox" name="auto_confirm" defaultChecked={data.auto_confirm === '1'} /> Confirm online bookings automatically (otherwise they wait for you as “Requested”)
          </label>
          <div className="admin-save-row admin-span-all"><button className="admin-btn admin-btn--primary" disabled={s.busy}>Save</button><Message msg={s.msg} /></div>
        </form>
        <p className="settings__note">
          The phone, address and hours printed on the public pages come from the website build (client/src/config/business.ts).
          Change them there too and rebuild, so search engines see the same details.
        </p>
      </Card>
      <Card title="Change your password">
        <form onSubmit={changePassword} className="admin-form admin-form--3">
          <LabeledField label="Current password"><input name="current" type="password" required autoComplete="current-password" className="admin-input" /></LabeledField>
          <LabeledField label="New password (10+ characters)"><input name="next" type="password" required minLength={10} autoComplete="new-password" className="admin-input" /></LabeledField>
          <LabeledField label="New password again"><input name="again" type="password" required minLength={10} autoComplete="new-password" className="admin-input" /></LabeledField>
          <div className="admin-save-row admin-span-all"><button className="admin-btn admin-btn--primary" disabled={pw.busy}>Change password</button><Message msg={pw.msg} /></div>
        </form>
      </Card>
    </div>
  );
}
