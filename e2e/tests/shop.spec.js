import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoSideScroll, mobile, signIn, watchErrors } from './helpers.js';

const { default: writeExcel } = await import(`file:///${createRequire(new URL('../../client/package.json', import.meta.url)).resolve('write-excel-file/node').replaceAll('\\', '/')}`);
const excel = async (rows) => ({ name: 'products.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: await writeExcel(rows.map((r) => r.map((value) => (value === null ? null : { value })))).toBuffer() });

/** The whole life of an order: the shop uploads products from Excel, a customer orders and tracks, the shop hands it over. */
test('upload products, order one online, track it, collect it', async ({ page }, info) => {
  const noErrors = watchErrors(page);
  const name = `E2E mouse ${info.project.name} ${Date.now()}`;
  await signIn(page);
  await page.goto('/admin/products');
  await page.getByRole('button', { name: 'Upload Excel' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Excel' }).click();
  expect((await download).suggestedFilename()).toBe('computer-world-products.xlsx');

  const file = page.getByLabel('Excel file (.xlsx)');
  await file.setInputFiles(await excel([['Name', 'Category', 'Price'], [name, 'Toys', 'cheap']]));
  await expect(page.getByText('Row 2: Category "Toys" does not exist')).toBeVisible();
  await expect(page.getByText('Row 2: Price "cheap" is not a number')).toBeVisible();
  await file.setInputFiles(await excel([['Name', 'Category', 'Price', 'Stock'], [name, 'Keyboards & mice', 499.5, 2]]));
  await expect(page.getByRole('cell', { name })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Save 1 products' }).click();
  await expect(page.getByText(name)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  // A photo for it: a file that is not a picture is refused, a large one is shrunk
  await page.locator('.product-item', { hasText: name }).getByRole('button', { name: 'Edit' }).click();
  const photo = page.getByLabel('Photo', { exact: true });
  await photo.setInputFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') });
  await expect(page.getByText('could not be opened as a photo')).toBeVisible();
  const big = await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 3000, height: 2000 }); const x = c.getContext('2d'); x.fillStyle = '#2d628c'; x.fillRect(300, 300, 2000, 1000); return c.toDataURL('image/png').split(',')[1]; });
  await photo.setInputFiles({ name: 'IMG 01.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  const picture = page.getByRole('img', { name: 'Product photo' });
  await expect(page.getByText('Photo ready')).toBeVisible();
  await expect(picture).toHaveAttribute('src', /^\/uploads\//);
  await expect.poll(() => picture.evaluate((i) => [i.naturalWidth, i.naturalHeight])).toEqual([1000, 667]);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.product-item', { hasText: name }).locator('img')).toHaveAttribute('src', /^\/uploads\//);

  // The customer
  await page.goto('/');
  await page.getByRole('button', { name: 'Keyboards & mice' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name }).locator('img')).toHaveAttribute('src', /^\/uploads\//);
  await page.getByRole('button', { name: `Add to cart: ${name}` }).click();
  await page.getByRole('group', { name }).getByRole('button', { name: 'One more' }).click();
  await expect(page.getByRole('group', { name }).getByRole('button', { name: 'One more' })).toBeDisabled(); // only 2 in stock
  await page.getByRole('button', { name: /View cart \(2\) · ₹999/ }).click();
  const cart = page.getByRole('dialog');
  await cart.getByRole('button', { name: 'Place order' }).click();
  await expect(cart.getByText('Enter your full name')).toBeVisible();
  await expectAccessible(page);
  await expectNoSideScroll(page);
  const phone = mobile();
  await cart.getByLabel('Your name').fill('E2E Shopper');
  await cart.getByLabel('Mobile number').fill(phone);
  await cart.getByRole('checkbox').check();
  await cart.getByRole('button', { name: 'Place order' }).click();
  await expect(cart.getByRole('heading', { name: 'Order placed' })).toBeVisible();
  const reference = (await cart.getByText(/^CWS-/).innerText()).trim();
  await expectAccessible(page);

  await cart.getByRole('link', { name: 'Check order status' }).click();
  await page.getByRole('button', { name: 'Show status' }).click();
  await expect(page.getByRole('heading', { name: 'Order received' })).toBeVisible();
  await expect(page.getByText(`2 × ${name}`)).toBeVisible();
  await expectAccessible(page);

  // Both pieces are reserved, so nobody else can order them
  await page.goto('/');
  await page.getByRole('button', { name: 'Keyboards & mice' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name }).getByText('Not in stock')).toBeVisible();
  await expect(page.getByRole('button', { name: /View cart/ })).toHaveCount(0);

  // The shop
  await page.goto('/admin/orders');
  const order = page.locator('.admin-card', { hasText: reference });
  await expect(order).toContainText(phone);
  await expectAccessible(page);
  await order.getByRole('button', { name: 'Ready to collect' }).click();
  await page.getByLabel('Show').selectOption('ready');
  await order.getByRole('button', { name: 'Paid and collected' }).click();
  await page.getByLabel('Show').selectOption('collected');
  await expect(order).toContainText('Collected');
  noErrors();
});
