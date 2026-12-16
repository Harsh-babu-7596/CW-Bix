import { useState } from 'react';
import { del, get } from '../api';
import { money } from '../lib/format';
import { useAction, useLoad } from '../lib/hooks';
import { Card } from '../ui/Card';
import { Loading } from '../ui/Loading';
import { Message } from '../ui/Message';
import { ProductForm, type Category, type Product } from './ProductForm';
import './Products.css';

/** Product list. Epson printers appear on the Epson page; a price shows only when entered here. */
export function Products() {
  const { data, error, reload } = useLoad(() => get<{ categories: Category[]; products: Product[] }>('/products'), []);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const act = useAction();
  if (!data) return <Loading error={error} />;

  const saved = () => { setEditing(null); reload(); };
  const remove = async (p: Product) => {
    const sure = confirm(`Delete ${p.name}? This cannot be undone. Untick "Show on the website" instead to hide it.`);
    if (sure && await act.run(() => del(`/products/${p.id}`), 'Deleted')) reload();
  };

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1 className="admin-page__title">Products</h1>
        <button className="admin-btn admin-btn--primary" onClick={() => setEditing('new')}>Add product</button>
      </div>
      <p className="admin-muted">Enter prices only when they are current. Empty price shows “Ask on WhatsApp”. Epson printers show on the Epson page.</p>
      <Message msg={act.msg} />
      {editing === 'new' && <Card title="New product"><ProductForm categories={data.categories} onSaved={saved} onCancel={() => setEditing(null)} /></Card>}
      <Card>
        <ul className="admin-list">
          {data.products.map((p) => (
            <li key={p.id} className="product-item">
              {editing === p.id ? <ProductForm product={p} categories={data.categories} onSaved={saved} onCancel={() => setEditing(null)} /> : (
                <div className="product-item__row">
                  {p.image_url ? <img src={p.image_url} alt="" width="56" height="56" className="product-item__image" /> : <span className="product-item__image" />}
                  <span className="product-item__info">
                    <span className="product-item__name">{p.name}{!p.enabled && <span className="product-item__hidden">hidden</span>}</span>
                    <span className="admin-muted">{p.category} · {money(p.price)}</span>
                  </span>
                  <button className="admin-btn admin-btn--line" onClick={() => setEditing(p.id)}>Edit</button>
                  <button className="admin-btn admin-btn--danger" onClick={() => remove(p)}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
