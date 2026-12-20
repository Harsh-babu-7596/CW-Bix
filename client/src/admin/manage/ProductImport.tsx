import { useState, type ChangeEvent } from 'react';
import { post } from '../api';
import { money } from '../lib/format';
import { useAction } from '../lib/hooks';
import { readProducts, sheetOf, type SheetResult } from '../lib/productSheet';
import { LabeledField } from '../ui/LabeledField';
import { Message } from '../ui/Message';
import type { Category, Product } from './ProductForm';
import './ProductImport.css';

/**
 * Upload an Excel file of products: choose the file, check the list, then save. Nothing is saved before that.
 * The Excel code downloads only when it is used. "single-thread" because the site's security policy blocks web workers.
 */
export function ProductImport({ categories, products, onSaved, onClose }: { categories: Category[]; products: Product[]; onSaved: () => void; onClose: () => void }) {
  const [result, setResult] = useState<SheetResult | null>(null);
  const act = useAction();
  const existing = new Set(products.map((p) => p.name.toLowerCase()));
  const ready = result && result.errors.length === 0 ? result.rows : null;

  const download = () => act.run(async () => {
    const { default: write } = await import('write-excel-file/universal-single-thread');
    const bold = { fontWeight: 'bold' as const };
    const rows = sheetOf(products, categories).map((r, i) => r.map((value) => (value === null ? null : { value, ...(i === 0 && bold) })));
    const blob = await write([
      { data: rows, sheet: 'Products', columns: [34, 24, 14, 12, 10, 40, 40, 34, 16].map((width) => ({ width })), stickyRowsCount: 1 },
      { data: [[{ value: 'Categories you can use', ...bold }], ...categories.map((c) => [{ value: c.name_en }])], sheet: 'Categories', columns: [{ width: 34 }] },
    ]).toBlob();
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'computer-world-products.xlsx' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }, 'Downloaded');

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResult(null); act.clear();
    if (!file) return;
    try {
      const { readSheet } = await import('read-excel-file/universal-single-thread');
      setResult(readProducts(await readSheet(file), categories));
    } catch { setResult({ rows: [], errors: ['This file could not be read. Save it as an Excel workbook (.xlsx) and choose it again.'] }); }
  };
  const save = async () => {
    const done = await act.run(() => post<{ created: number; updated: number }>('/products/import', { products: ready }));
    if (done) { setResult(null); onSaved(); }
  };

  return (
    <div className="product-import">
      <ol className="product-import__steps">
        <li>Download the Excel file. It has your current products and the right headings.</li>
        <li>Add a row for each new product, or change prices and stock. Name and Category are required. A product with the same name is updated; an empty cell changes nothing.</li>
        <li>Save it, choose it here, and check the list before saving.</li>
      </ol>
      <div className="product-import__row">
        <button type="button" className="admin-btn admin-btn--line" disabled={act.busy} onClick={download}>Download Excel</button>
        <LabeledField label="Excel file (.xlsx)"><input type="file" accept=".xlsx" onChange={choose} className="admin-input" /></LabeledField>
      </div>
      {result && result.errors.length > 0 && (
        <div role="alert" className="product-import__errors">
          <p className="admin-error">Nothing has been saved. Please correct this in the file and choose it again:</p>
          <ul>{result.errors.slice(0, 30).map((x) => <li key={x}>{x}</li>)}{result.errors.length > 30 && <li>and {result.errors.length - 30} more</li>}</ul>
        </div>
      )}
      {ready && (
        <div className="product-import__preview" tabIndex={0} role="region" aria-label="Products in the file">
          <table className="product-import__table">
            <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Change</th></tr></thead>
            <tbody>
              {ready.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td><td>{categories.find((c) => c.slug === r.category)?.name_en}</td><td>{r.price === undefined ? '' : money(r.price)}</td><td>{r.stock}</td>
                  <td>{existing.has(r.name.toLowerCase()) ? 'Update' : 'New'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="admin-actions">
        {ready && <button type="button" className="admin-btn admin-btn--primary" disabled={act.busy} onClick={save}>Save {ready.length} products</button>}
        <button type="button" className="admin-btn admin-btn--line" onClick={onClose}>Close</button>
        <Message msg={act.msg} />
      </div>
    </div>
  );
}
