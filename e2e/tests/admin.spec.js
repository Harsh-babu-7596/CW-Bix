import { expect, test } from '@playwright/test';
import { bookOnline, expectAccessible, expectNoSideScroll, signIn, watchErrors } from './helpers.js';

test.describe.configure({ mode: 'serial' });

test('wrong password is refused', async ({ page }) => {
  await page.goto('/admin');
  await page.getByLabel('Username').fill(process.env.E2E_ADMIN_USER);
  await page.getByLabel('Password').fill('definitely-wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('wrong');
});

test('staff handle a booking and the customer sees only public updates', async ({ page, browser }) => {
  const customer = await browser.newPage();
  const { reference, phone } = await bookOnline(customer);

  const noErrors = watchErrors(page);
  await signIn(page);
  const cookie = (await page.context().cookies()).find((c) => c.name === 'cw_admin');
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict' });
  await expectAccessible(page);

  await page.goto(`/admin/appointments?q=${reference}`);
  await page.getByRole('link', { name: new RegExp(reference) }).click();
  await expect(page.getByRole('heading', { name: new RegExp(reference) })).toBeVisible();
  await page.getByLabel('Status').selectOption('confirmed');
  await page.getByLabel('Message for the customer').fill('Please bring the power cable.');
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await expect(page.getByText('Status saved')).toBeVisible();
  await page.getByLabel('Add a note').fill('Internal: printhead may need replacing');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(page.getByText('Internal: printhead may need replacing')).toBeVisible();
  await page.getByLabel('Estimate').fill('850');
  await page.locator('form', { has: page.getByLabel('Estimate') }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await expectAccessible(page);
  noErrors();

  await customer.goto('/track-service');
  await customer.getByLabel('Reference').fill(reference);
  await customer.getByLabel('Mobile number').fill(phone);
  await customer.getByRole('button', { name: 'Show status' }).click();
  const main = customer.locator('main');
  await expect(main).toContainText('Appointment confirmed');
  await expect(main).toContainText('Please bring the power cable.');
  await expect(main).toContainText('850');
  await expect(main).not.toContainText('printhead may need');
});

test('a switched-off service cannot be booked', async ({ page, browser }) => {
  await signIn(page);
  await page.goto('/admin/services');
  const toggle = page.locator('li', { hasText: 'Print quality problem' }).getByRole('button');
  const setOn = async (on) => {
    if ((await toggle.getAttribute('aria-pressed')) !== String(on)) await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', String(on));
  };
  await setOn(false);
  try {
    const customer = await browser.newPage();
    await customer.goto('/book-appointment?centre=epson');
    const options = customer.getByLabel('Service required').locator('option');
    await expect(options.filter({ hasText: 'Ink system maintenance' })).toHaveCount(1);
    await expect(options.filter({ hasText: 'Print quality' })).toHaveCount(0);
  } finally {
    await setOn(true); // leave the catalogue as it was, even if the checks above fail
  }
});

test('walk-in booking and CSV export', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/new');
  await page.locator('input[name=name]').fill('Walk In Customer');
  await page.locator('input[name=phone]').fill('9811122233');
  await page.locator('select[name=deviceType]').selectOption('laptop');
  await page.locator('select[name=service]').selectOption('computer-repair');
  await page.locator('input[name=brand]').fill('HP');
  await page.locator('textarea[name=problem]').fill('Does not turn on');
  await page.getByRole('button', { name: 'Create booking' }).click();
  await expect(page.locator('h1')).toContainText('Device received');
  const csv = await page.evaluate(async () => { const r = await fetch('/api/admin/appointments.csv'); return { status: r.status, type: r.headers.get('content-type') }; });
  expect(csv).toEqual({ status: 200, type: 'text/csv; charset=utf-8' });
});

test('every admin page is accessible and fits the screen', async ({ page }) => {
  await signIn(page);
  for (const p of ['/admin', '/admin/appointments', '/admin/new', '/admin/enquiries', '/admin/products', '/admin/services', '/admin/centres', '/admin/settings']) {
    await page.goto(p);
    await page.locator('h1').waitFor();
    await page.waitForLoadState('networkidle');
    await expectAccessible(page);
    await expectNoSideScroll(page);
  }
});

test('signing out ends the session', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Username')).toBeVisible();
  expect(await page.evaluate(async () => (await fetch('/api/admin/dashboard')).status)).toBe(401);
});

test('the health page shows checks and visitors, and is accessible', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/health');
  await expect(page.getByRole('heading', { name: 'Health' })).toBeVisible();
  await expect(page.getByText('Database', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /bookings$/ }).last().focus();
  await expect(page.getByRole('figure', { name: 'Bookings per day' }).getByText(/\d+ bookings/).first()).toBeVisible();
  await expectAccessible(page);
  await expectNoSideScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/health-${page.viewportSize().width}.png`, fullPage: true });
});
