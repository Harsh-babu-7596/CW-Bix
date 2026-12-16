import { cloneElement, useId, useState, type ReactElement, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CircleCheck, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { business, centres, formatPhone, waLink, type CentreId } from '../config/business';
import { useLang } from '../i18n';
import { api, errorKey } from '../lib/api';
import { emailField, nameField, phoneField } from '../lib/util';

/** Rises into place once when scrolled to. Server HTML stays visible, so text never waits for JavaScript. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={false} whileInView={{ y: [22, 0] }} viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.55, delay, ease: [0.2, 0.7, 0.2, 1] }}>{children}</motion.div>
  );
}

/** Leans towards the mouse. Touch and reduced-motion visitors get a still card. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const transform = useMotionTemplate`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  return (
    <motion.div className={className} style={{ transform }}
      onPointerMove={(e) => {
        if (still || e.pointerType !== 'mouse') return;
        const b = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - b.left) / b.width - 0.5) * 7); rx.set(-((e.clientY - b.top) / b.height - 0.5) * 7);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}>{children}</motion.div>
  );
}

/** Connects a label, hint and error message to the one control inside it. */
export function Field({ label, hint, error, optional, children }: {
  label: string; hint?: string; error?: string; optional?: boolean; children: ReactElement<Record<string, unknown>>;
}) {
  const { t } = useLang();
  const id = useId();
  const note = error ? t.errors[error] ?? t.errors.required : hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}{optional && <span className="font-normal text-muted"> ({t.common.optional})</span>}</label>
      {cloneElement(children, { id, 'aria-invalid': Boolean(error), 'aria-describedby': note ? `${id}-n` : undefined, className: `field ${children.props.className ?? ''}` })}
      {note && <p id={`${id}-n`} role={error ? 'alert' : undefined} className={`mt-1.5 text-[0.95rem] ${error ? 'text-danger' : 'text-muted'}`}>{note}</p>}
    </div>
  );
}

/** Phone and WhatsApp, offered wherever something online fails. */
export function ReachUs({ message, centre }: { message: string; centre?: CentreId }) {
  const { t } = useLang();
  const phone = (centre && centres[centre].phone) ?? business.phone;
  return (
    <div className="flex flex-wrap gap-3">
      <a className="btn btn-line bg-white" href={`tel:${phone}`}><Phone size={18} />{formatPhone(phone)}</a>
      <a className="btn btn-line bg-white" href={waLink(message)} target="_blank" rel="noreferrer"><MessageCircle size={18} />{t.common.whatsapp}</a>
    </div>
  );
}

/** One branch: address, phone and hours, with a plain note where a detail is still missing. */
export function Location({ id, className = '' }: { id: CentreId; className?: string }) {
  const { t, tr } = useLang();
  const c = centres[id];
  return (
    <div className={className}>
      <h3>{tr(c.name)}</h3>
      <div className="mt-4 space-y-3">
        <p className="flex gap-3"><MapPin size={20} className="mt-1 shrink-0 opacity-70" /><span>{c.address ? tr(c.address) : t.contact.addressTbc}</span></p>
        <p className="flex gap-3"><Phone size={20} className="mt-1 shrink-0 opacity-70" /><a className="font-semibold underline-offset-4 hover:underline" href={`tel:${c.phone ?? business.phone}`}>{formatPhone(c.phone ?? business.phone)}{!c.phone && <span className="block text-[0.95rem] font-normal opacity-80">{t.contact.phoneTbc}</span>}</a></p>
        <p className="flex gap-3"><Clock size={20} className="mt-1 shrink-0 opacity-70" /><span>{c.hours ? <>{tr(c.hours.days)}<br />{c.hours.time}</> : t.contact.hoursTbc}</span></p>
      </div>
      {c.mapsUrl && <a href={c.mapsUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t.common.directions}</a>}
    </div>
  );
}

const enquirySchema = z.object({
  name: nameField, phone: phoneField, email: emailField, topic: z.string(), message: z.string().trim().min(3, 'required').max(2000),
});
type EnquiryIn = z.input<typeof enquirySchema>;
type EnquiryOut = z.output<typeof enquirySchema>;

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
  if (done) return (
    <div role="status" className="grid min-h-80 content-center justify-items-start gap-3">
      <CircleCheck size={44} className="text-electric" /><h3 className="text-2xl">{t.contact.sent}</h3><p>{t.contact.sentText}</p>
      <button className="link min-h-11" onClick={() => setDone(false)}>{t.contact.another}</button>
    </div>
  );
  return (
    <form onSubmit={send} noValidate className="space-y-5">
      <h3 className="text-2xl">{t.contact.formTitle}</h3>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.contact.name} error={errors.name?.message}><input autoComplete="name" {...register('name')} /></Field>
        <Field label={t.contact.phone} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
        <Field label={t.contact.email} optional error={errors.email?.message}><input type="email" autoComplete="email" {...register('email')} /></Field>
        <Field label={t.contact.topic}><select {...register('topic')}>{Object.entries(t.contact.topics).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      </div>
      <Field label={t.contact.message} error={errors.message?.message}><textarea rows={4} {...register('message')} /></Field>
      {failure && <div role="alert" className="space-y-3 rounded-2xl bg-mist p-4"><p>{t.errors[failure]}</p><ReachUs message={t.wa.messages.general} /></div>}
      <button className="btn btn-primary w-full sm:w-auto" disabled={isSubmitting}>{isSubmitting ? t.contact.sending : t.contact.send}</button>
    </form>
  );
}
