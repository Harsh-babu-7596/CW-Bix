import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CircleCheck } from 'lucide-react';
import { useLang } from '../../i18n';
import { api, errorKey } from '../../lib/api';
import { emailField, nameField, phoneField } from '../../lib/util';
import { Field } from './Field';
import { ReachUs } from './ReachUs';
import './EnquiryForm.css';

const enquirySchema = z.object({
  name: nameField, phone: phoneField, email: emailField, topic: z.string(),
  message: z.string().trim().min(3, 'required').max(2000),
});
type EnquiryIn = z.input<typeof enquirySchema>;
type EnquiryOut = z.output<typeof enquirySchema>;

/** Contact form. Success is shown only after the server has stored the enquiry. */
export function EnquiryForm({ topic = 'general', message = '' }: { topic?: string; message?: string }) {
  const { t } = useLang();
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<EnquiryIn, unknown, EnquiryOut>({
    resolver: zodResolver(enquirySchema), defaultValues: { name: '', phone: '', email: '', topic, message },
  });

  const send = handleSubmit(async (v) => {
    setFailure('');
    try { await api.enquire({ ...v, email: v.email || undefined }); reset(); setDone(true); }
    catch (e) { setFailure(errorKey(e, t.errors)); }
  });

  if (done) {
    return (
      <div role="status" className="enquiry-sent">
        <CircleCheck size={44} className="enquiry-sent__icon" />
        <h3 className="enquiry-form__title">{t.contact.sent}</h3>
        <p>{t.contact.sentText}</p>
        <button className="link enquiry-sent__again" onClick={() => setDone(false)}>{t.contact.another}</button>
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate className="enquiry-form">
      <h3 className="enquiry-form__title">{t.contact.formTitle}</h3>
      <div className="enquiry-form__grid">
        <Field label={t.contact.name} error={errors.name?.message}><input autoComplete="name" {...register('name')} /></Field>
        <Field label={t.contact.phone} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
        <Field label={t.contact.email} optional error={errors.email?.message}><input type="email" autoComplete="email" {...register('email')} /></Field>
        <Field label={t.contact.topic}>
          <select {...register('topic')}>{Object.entries(t.contact.topics).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </Field>
      </div>
      <Field label={t.contact.message} error={errors.message?.message}><textarea rows={4} {...register('message')} /></Field>
      {failure && (
        <div role="alert" className="enquiry-form__failure">
          <p>{t.errors[failure]}</p>
          <ReachUs message={t.wa.messages.general} />
        </div>
      )}
      <button className="btn btn-primary enquiry-form__submit" disabled={isSubmitting}>{isSubmitting ? t.contact.sending : t.contact.send}</button>
    </form>
  );
}
