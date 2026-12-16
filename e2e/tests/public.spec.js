import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoSideScroll, watchErrors } from './helpers.js';

const pages = [['/', /Your Technology/], ['/epson-service-center', /Epson/], ['/hp-service-center', /HP/], ['/book-appointment', /appointment/i], ['/track-service', /Track/]];

for (const [path, heading] of pages) {
  test(`${path} loads, is accessible and fits the screen`, async ({ page }) => {
    const noErrors = watchErrors(page);
    const res = await page.goto(path);
    expect(res.status()).toBe(200);
    await expect(page.locator('h1')).toContainText(heading);
    await expectAccessible(page);
    await expectNoSideScroll(page);
    noErrors();
  });
}

test('unknown pages return 404', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res.status()).toBe(404);
});

test('pages work without JavaScript (prerendered)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/hp-service-center');
  await expect(page.locator('h1')).toBeVisible();
  await ctx.close();
});

test('Hindi is remembered after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'हिं' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expectNoSideScroll(page);
});

test('robots.txt keeps the admin area out of search engines', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toContain('Disallow: /admin');
});
