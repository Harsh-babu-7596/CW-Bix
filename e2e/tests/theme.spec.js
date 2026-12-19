import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoSideScroll, signIn, watchErrors } from './helpers.js';

const html = (page) => page.locator('html');

/** The toggle is in the header from 640px, and inside the menu on phones. */
async function darkModeButton(page) {
  const width = page.viewportSize().width;
  if (width < 640) await page.getByRole('button', { name: 'Open menu' }).click();
  return page.getByRole('button', { name: 'Dark mode' });
}

test('dark mode switches on, is remembered, and switches off', async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(html(page)).toHaveAttribute('data-theme', 'light');

  const toggle = await darkModeButton(page);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  // The page really changed colour (not just the attribute)
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(15, 23, 42)');

  await page.reload();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark'); // set before React loads, by the head script
  await expectAccessible(page);
  await expectNoSideScroll(page);

  const again = await darkModeButton(page);
  await expect(again).toHaveAttribute('aria-pressed', 'true');
  await again.click();
  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  noErrors();
});

test('without a choice, the device setting is followed', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto('/epson-service-center');
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expectAccessible(page);
  await ctx.close();
});

test('dark pages are accessible: booking, tracking and admin', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  for (const path of ['/book-appointment?centre=epson', '/track-service', '/hp-service-center']) {
    await page.goto(path);
    await page.locator('h1').waitFor();
    await expectAccessible(page);
  }
  await signIn(page);
  await expectAccessible(page);
  await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute('aria-pressed', 'true');
  await ctx.close();
});
