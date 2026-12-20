import { describe, expect, test } from 'vitest';
import { readProducts, sheetOf } from '../src/admin/lib/productSheet';
import type { Category, Product } from '../src/admin/manage/ProductForm';
import { cartLines, cartTotal } from '../src/lib/cart';
import type { LiveProduct } from '../src/lib/live';

const product = (id: number, price: number | null, canOrder: number): LiveProduct => ({ id, price, canOrder, name: `P${id}`, category: 'laptops', brand: null, description: null, image: null });

describe('cart', () => {
  test('leaves out what cannot be bought and cuts quantities to what is there', () => {
    const lines = cartLines({ 1: 4, 2: 1, 3: 1, 99: 2 }, [product(1, 100, 2), product(2, null, 0), product(3, 50, 0)]);
    expect(lines.map((l) => [l.product.id, l.quantity])).toEqual([[1, 2]]);
  });
  test('adds without rounding errors', () => {
    expect(cartTotal(cartLines({ 1: 3, 2: 1 }, [product(1, 0.1, 5), product(2, 499.5, 5)]))).toBe(499.8);
  });
});

describe('products from Excel', () => {
  const categories: Category[] = [{ id: 1, slug: 'printers', name_en: 'Printers' }, { id: 2, slug: 'keyboards-mice', name_en: 'Keyboards & mice' }];
  test('reads rows, accepts ₹ and commas, and leaves empty cells out', () => {
    const r = readProducts([['name', 'CATEGORY', 'Price', 'Stock', 'Show on website', 'Extra'], ['Mouse', 'keyboards & mice', '₹ 1,499', 5, 'No', 'x'], [null, null, null], ['Printer', 'printers', null, null, null, null]], categories);
    expect(r.errors).toEqual([]);
    expect(r.rows).toEqual([{ name: 'Mouse', category: 'keyboards-mice', price: 1499, stock: 5, enabled: false }, { name: 'Printer', category: 'printers' }]);
  });
  test('reports every problem with its Excel row number', () => {
    const r = readProducts([['Name', 'Category', 'Price', 'Stock'], ['A1', 'Printers', 'cheap', 1.5], ['a1', 'Toys', 1, 1], ['', 'Printers', 1, 1]], categories);
    expect(r.errors).toHaveLength(5);
    expect(r.errors[0]).toMatch(/^Row 2: Price/);
    expect(r.errors.at(-1)).toMatch(/^Row 4: Name/);
  });
  test('needs the headings', () => { expect(readProducts([['Mouse', 5]], categories).errors).toHaveLength(1); });
  test('a downloaded list uploads again unchanged', () => {
    const p: Product = { id: 1, category: 'printers', name: 'L1250', brand: 'Epson', description_en: 'Print', description_hi: null, image_url: '/images/products/l1250.webp', price: 12999, stock: 2, enabled: true, sort_order: 0 };
    expect(readProducts(sheetOf([p], categories), categories)).toEqual({ errors: [], rows: [{ name: 'L1250', category: 'printers', brand: 'Epson', description_en: 'Print', image_url: '/images/products/l1250.webp', price: 12999, stock: 2, enabled: true }] });
  });
});
