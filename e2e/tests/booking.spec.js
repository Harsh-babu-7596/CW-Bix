import { expect, test } from '@playwright/test';
import { bookOnline, watchErrors } from './helpers.js';

test('a customer books online and tracks the booking', async ({ page }) => {
  const noErrors = watchErrors(page);
  const { reference, phone } = await bookOnline(page);
  expect(reference).toMatch(/^CW-[2-9A-Z]{8}$/);

  await page.getByRole('link', { name: 'Track this booking' }).click();
  await page.getByLabel('Mobile number').fill(phone);
  await page.getByRole('button', { name: 'Show status' }).click();
  await expect(page.getByRole('heading', { name: 'Appointment requested' })).toBeVisible();
  noErrors();
});

test('tracking with the wrong mobile number shows nothing', async ({ page }) => {
  const { reference } = await bookOnline(page, { centre: 'hp' });
  await page.goto('/track-service');
  await page.getByLabel('Booking reference').fill(reference);
  await page.getByLabel('Mobile number').fill('9999999999');
  await page.getByRole('button', { name: 'Show status' }).click();
  await expect(page.getByRole('alert')).toContainText('No booking');
});

test('the form checks the details before sending', async ({ page }) => {
  await page.goto('/book-appointment?centre=epson');
  await page.getByRole('button', { name: 'Continue' }).click();
  expect(await page.getByRole('alert').count()).toBeGreaterThanOrEqual(1);
});
