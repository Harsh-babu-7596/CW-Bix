import type { Category, Product } from '../manage/ProductForm';

/** The columns of the Excel file, in order. Headings are matched without regard to capitals; extra columns are ignored. */
export const COLUMNS = ['Name', 'Category', 'Brand', 'Price', 'Stock', 'Description', 'Description (Hindi)', 'Image path', 'Show on website'] as const;
type Column = (typeof COLUMNS)[number];

/** One row ready for the server. Empty cells are left out, so they never erase what is already saved. */
export interface ProductRow {
  name: string; category: string; brand?: string; price?: number; stock?: number;
  description_en?: string; description_hi?: string; image_url?: string; enabled?: boolean;
}
export interface SheetResult { rows: ProductRow[]; errors: string[] }

const clean = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
/** "₹ 1,499" and 1499 both become 1499. */
const number = (v: string) => Number(v.replace(/[₹,\s]|rs\.?/gi, ''));

/** Checks every row first and reports all problems together, with the row number as Excel shows it. */
export function readProducts(sheet: unknown[][], categories: Category[]): SheetResult {
  const errors: string[] = [], rows: ProductRow[] = [], seen = new Map<string, number>();
  const heads = (sheet[0] ?? []).map((h) => clean(h).toLowerCase());
  const col = (name: Column) => heads.indexOf(name.toLowerCase());
  if (col('Name') < 0 || col('Category') < 0) return { rows, errors: ['The first row must have the headings Name and Category. Use "Download Excel" and fill that file in.'] };

  sheet.slice(1).forEach((cells, i) => {
    if (cells.every((c) => clean(c) === '')) return;
    const get = (name: Column) => (col(name) < 0 ? '' : clean(cells[col(name)]));
    const before = errors.length;
    const problem = (text: string) => { errors.push(`Row ${i + 2}: ${text}`); };
    const text = (name: Column, max: number) => {
      const value = get(name);
      if (value.length > max) problem(`${name} is too long (at most ${max} letters)`);
      return value || undefined;
    };

    const name = get('Name'), key = name.toLowerCase(), wanted = get('Category').toLowerCase();
    const category = categories.find((c) => c.slug === wanted || c.name_en.toLowerCase() === wanted);
    if (name.length < 2 || name.length > 120) problem('Name is missing, or longer than 120 letters');
    else if (seen.has(key)) problem(`"${name}" is already in row ${seen.get(key)}`);
    else seen.set(key, i + 2);
    if (!category) problem(wanted ? `Category "${get('Category')}" does not exist` : 'Category is missing');

    const row: ProductRow = { name, category: category?.slug ?? '' };
    const price = get('Price'), stock = get('Stock'), image = get('Image path'), show = get('Show on website').toLowerCase();
    if (price) { row.price = number(price); if (!(row.price >= 0 && row.price <= 10_000_000)) problem(`Price "${price}" is not a number`); }
    if (stock) { row.stock = number(stock); if (!Number.isInteger(row.stock) || row.stock < 0 || row.stock > 9999) problem(`Stock "${stock}" must be a whole number from 0 to 9999`); }
    if (image) { row.image_url = image; if (!/^\/[A-Za-z0-9/_.-]{1,290}$/.test(image)) problem('Image path must be on this website, like /images/products/l1250.webp'); }
    if (show) { row.enabled = /^(yes|y|true|1)$/.test(show); if (!row.enabled && !/^(no|n|false|0)$/.test(show)) problem('Show on website must be yes or no'); }
    const brand = text('Brand', 60), en = text('Description', 500), hi = text('Description (Hindi)', 500);
    if (brand) row.brand = brand;
    if (en) row.description_en = en;
    if (hi) row.description_hi = hi;
    if (errors.length === before) rows.push(row);
  });
  if (!errors.length && !rows.length) errors.push('The file has no products below the headings.');
  if (rows.length > 500) errors.push('At most 500 products can be uploaded at once. Please split the file.');
  return { rows, errors };
}

/** The current products in the same layout, so the downloaded file can be edited and uploaded again. */
export const sheetOf = (products: Product[], categories: Category[]): (string | number | null)[][] => [
  [...COLUMNS],
  ...products.map((p) => [p.name, categories.find((c) => c.slug === p.category)?.name_en ?? p.category, p.brand, p.price, p.stock,
    p.description_en, p.description_hi, p.image_url, p.enabled ? 'yes' : 'no']),
];
