import type { FormEvent } from 'react';
import { patch, post } from '../api';
import { useAction } from '../lib/hooks';
import { LabeledField } from '../ui/LabeledField';
import { Message } from '../ui/Message';

export interface Category { id: number; slug: string; name_en: string }
export interface Product {
  id: number; category: string; name: string; brand: string | null; description_en: string | null; description_hi: string | null;
  image_url: string | null; price: number | null; enabled: boolean; sort_order: number;
}

/** Add a product (no `product`) or edit one. */
export function ProductForm({ product: p, categories, onSaved, onCancel }: { product?: Product; categories: Category[]; onSaved: () => void; onCancel?: () => void }) {
  const act = useAction();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = {
      category: f.category, name: f.name, brand: f.brand, description_en: f.description_en, description_hi: f.description_hi, image_url: f.image_url,
      price: f.price === '' ? null : Number(f.price), enabled: f.enabled === 'on', sort_order: Number(f.sort_order || 0),
    };
    if (await act.run(() => (p ? patch(`/products/${p.id}`, body) : post('/products', body)))) onSaved();
  };
  return (
    <form onSubmit={submit} className="admin-form admin-form--3">
      <LabeledField label="Category">
        <select name="category" className="admin-input" defaultValue={p?.category ?? 'printers'}>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name_en}</option>)}</select>
      </LabeledField>
      <LabeledField label="Name"><input name="name" required minLength={2} maxLength={120} defaultValue={p?.name} className="admin-input" /></LabeledField>
      <LabeledField label="Brand"><input name="brand" maxLength={60} defaultValue={p?.brand ?? ''} className="admin-input" /></LabeledField>
      <LabeledField label="Description (English)" className="admin-span-all"><input name="description_en" maxLength={500} defaultValue={p?.description_en ?? ''} className="admin-input" /></LabeledField>
      <LabeledField label="Description (Hindi)" className="admin-span-all"><input name="description_hi" maxLength={500} defaultValue={p?.description_hi ?? ''} className="admin-input" lang="hi" /></LabeledField>
      <LabeledField label="Image path (on this site, e.g. /images/products/l1250.webp)"><input name="image_url" maxLength={300} pattern="/[A-Za-z0-9/_.\-]+" defaultValue={p?.image_url ?? ''} className="admin-input" /></LabeledField>
      <LabeledField label="Price ₹ (leave empty for “ask for price”)"><input name="price" type="number" min="0" step="1" defaultValue={p?.price ?? ''} className="admin-input" /></LabeledField>
      <LabeledField label="Order"><input name="sort_order" type="number" defaultValue={p?.sort_order ?? 0} className="admin-input" /></LabeledField>
      <label className="admin-check"><input type="checkbox" name="enabled" defaultChecked={p?.enabled ?? true} /> Show on the website</label>
      <div className="admin-actions admin-span-all">
        <button className="admin-btn admin-btn--primary" disabled={act.busy}>{p ? 'Save' : 'Add product'}</button>
        {onCancel && <button type="button" className="admin-btn admin-btn--line" onClick={onCancel}>Cancel</button>}
        <Message msg={act.msg} />
      </div>
    </form>
  );
}
