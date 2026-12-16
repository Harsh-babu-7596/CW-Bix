import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Fails the test on any script error or console error (including blocked by the security policy). */
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return () => expect(errors, errors.join('\n')).toEqual([]);
}

export async function expectAccessible(page) {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}

export async function expectNoSideScroll(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

/** A unique valid Indian mobile number, so runs never collide. */
export const mobile = () => `9${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 900 + 100)}`;

/** Books through the real form: preset centre, first service, first free time. Returns the reference. */
export async function bookOnline(page, { centre = 'epson', name = 'E2E Customer', phone = mobile(), problem = 'Prints have white lines across the page' } = {}) {
  await page.goto(`/book-appointment?centre=${centre}`);
  const service = page.getByLabel('Service required');
  await service.selectOption({ index: 1 });
  await page.getByLabel('What is the problem?').fill(problem);
  await page.getByRole('button', { name: 'Continue' }).click();
  const days = page.locator('fieldset button');
  const freeTime = page.locator('button:not([disabled])', { hasText: /^\d+:\d\d [AP]M$/ });
  for (let i = 1; i < await days.count(); i++) {
    await days.nth(i).click();
    try { await freeTime.first().waitFor({ timeout: 3000 }); break; } catch { /* closed or full day: try the next */ }
  }
  await freeTime.first().click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Mobile number').fill(phone);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Request appointment' }).click();
  await expect(page.getByText('Request received')).toBeVisible();
  const reference = (await page.locator('p', { hasText: /^CW-/ }).innerText()).trim();
  return { reference, phone };
}

export async function signIn(page) {
  await page.goto('/admin');
  await page.getByLabel('Username').fill(process.env.E2E_ADMIN_USER);
  await page.getByLabel('Password').fill(process.env.E2E_ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}
