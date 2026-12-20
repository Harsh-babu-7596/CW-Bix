import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CircleCheck, X } from 'lucide-react';
import { Field } from '../../../components/common/Field';
import { ReachUs } from '../../../components/common/ReachUs';
import { centres } from '../../../config/business';
import { useLang } from '../../../i18n';
import { api, ApiError, errorKey, type OrderCreated } from '../../../lib/api';
import { cartTotal, type CartLine } from '../../../lib/cart';
import { refreshSite } from '../../../lib/live';
import { emailField, formatMoney, nameField, newRequestKey, phoneField } from '../../../lib/util';
import { Quantity } from './Quantity';
import './CartDialog.css';

const schema = z.object({ name: nameField, phone: phoneField, email: emailField, notes: z.string().trim().max(500), consent: z.boolean().refine(Boolean, 'consent') });
type In = z.input<typeof schema>;
type Out = z.output<typeof schema>;
/** Problems with the cart itself, which the customer can fix here. For anything else, phone and WhatsApp are offered. */
const CART_PROBLEMS = ['out_of_stock', 'price_changed'];

/**
 * Cart and checkout in one window: the products, the total, the customer's details, then the order reference.
 * The order is only shown as placed after the server has stored it. Payment happens at the shop.
 */
export function CartDialog({ lines, onQuantity, onOrdered, onClose }: {
  lines: CartLine[]; onQuantity: (id: number, n: number) => void; onOrdered: () => void; onClose: () => void;
}) {
  const { t, tr } = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const requestKey = useRef(''); // the same key on a retry means the same order, so a double tap cannot order twice
  const [done, setDone] = useState<(OrderCreated & { phone: string }) | null>(null);
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({
    resolver: zodResolver(schema), defaultValues: { name: '', phone: '', email: '', notes: '', consent: false },
  });
  const total = cartTotal(lines), shop = centres['computer-world'];
  const contents = lines.map((l) => `${l.product.id}x${l.quantity}`).join();

  useEffect(() => {
    const box = dialog.current!;
    box.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; box.close(); };
  }, []);
  useEffect(() => { requestKey.current = ''; }, [contents]); // a changed cart is a new order
  useEffect(() => { if (done) heading.current?.focus(); }, [done]);

  const submit = handleSubmit(async (v) => {
    setFailure('');
    requestKey.current ||= newRequestKey();
    try {
      const order = await api.createOrder({
        requestKey: requestKey.current, total, name: v.name, phone: v.phone, email: v.email || undefined, notes: v.notes || undefined, consent: true,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      setDone({ ...order, phone: v.phone });
      onOrdered();
      void refreshSite();
    } catch (e) {
      const key = errorKey(e, t.errors);
      if (!(e instanceof ApiError && e.code === 'offline')) requestKey.current = '';
      setFailure(key);
      dialog.current?.scrollTo({ top: 0 });
      if (CART_PROBLEMS.includes(key)) void refreshSite();
    }
  });

  return (
    <dialog ref={dialog} className="cart" aria-labelledby="cart-title" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="cart__body">
        <div className="cart__head">
          <h2 id="cart-title" ref={heading} tabIndex={-1} className="cart__title">{done ? t.shop.done : t.shop.cart}</h2>
          <button type="button" onClick={onClose} aria-label={t.shop.close} className="cart__close"><X aria-hidden /></button>
        </div>

        {done ? (
          <div className="cart__done">
            <CircleCheck size={48} strokeWidth={1} className="cart__done-icon" aria-hidden />
            <p>{t.shop.doneText}</p>
            <div className="cart__reference-box">
              <p>{t.shop.reference}</p>
              <p className="cart__reference">{done.reference}</p>
              <p>{t.shop.keep}</p>
            </div>
            <p className="cart__total"><span>{t.shop.total}</span><span>{formatMoney(done.total)}</span></p>
            <p className="cart__note">{t.shop.payAtShop}</p>
            <p><strong>{t.shop.collect}:</strong> {tr(shop.name)}, {tr(shop.address!)}. {tr(shop.hours!.days)}, {shop.hours!.time}</p>
            <Link to="/track-service" state={{ reference: done.reference, phone: done.phone }} className="btn btn-line">{t.shop.track}</Link>
          </div>
        ) : (
          <>
            {failure && (
              <div role="alert" className="cart__failure">
                <p>{t.errors[failure]}</p>
                {!CART_PROBLEMS.includes(failure) && <ReachUs message={t.wa.messages.product} />}
              </div>
            )}
            {lines.length === 0 ? <p className="cart__empty">{t.shop.empty}</p> : (
              <>
                <ul>
                  {lines.map(({ product: p, quantity }) => (
                    <li key={p.id} className="cart-line">
                      <span className="cart-line__name">{p.name}<span className="cart-line__each">{formatMoney(p.price!)} {t.shop.each}</span></span>
                      <Quantity name={p.name} value={quantity} max={p.canOrder} onChange={(n) => onQuantity(p.id, n)} />
                    </li>
                  ))}
                </ul>
                <p className="cart__total"><span>{t.shop.total}</span><span>{formatMoney(total)}</span></p>
                <p className="cart__note">{t.shop.payAtShop}</p>
                <form onSubmit={submit} noValidate className="cart__form">
                  <h3>{t.shop.details}</h3>
                  <div className="cart__fields">
                    <Field label={t.contact.name} error={errors.name?.message}><input autoComplete="name" {...register('name')} /></Field>
                    <Field label={t.contact.phone} error={errors.phone?.message}><input type="tel" autoComplete="tel-national" {...register('phone')} /></Field>
                    <Field label={t.contact.email} optional error={errors.email?.message}><input type="email" autoComplete="email" {...register('email')} /></Field>
                    <Field label={t.shop.notes} optional><input maxLength={500} {...register('notes')} /></Field>
                  </div>
                  <div>
                    <label htmlFor="order-consent" className="cart__consent">
                      <input id="order-consent" type="checkbox" className="cart__consent-box" aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? 'order-consent-n' : undefined} {...register('consent')} />
                      {t.shop.consent}
                    </label>
                    {errors.consent && <p id="order-consent-n" role="alert" className="cart__consent-error">{t.errors.consent}</p>}
                  </div>
                  <p className="cart__note"><strong>{t.shop.collect}:</strong> {tr(shop.name)}, {tr(shop.landmarkShort!)}</p>
                  <button className="btn btn-accent cart__submit" disabled={isSubmitting}>{isSubmitting ? t.shop.placing : t.shop.place}</button>
                </form>
              </>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
