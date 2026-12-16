import { describe, expect, test } from 'vitest';
import { cleanPhone, emailField, formatDate, formatTime, nameField, newRequestKey, phoneField, todayIST } from '../src/lib/util';

describe('mobile numbers', () => {
  test.each(['9876543210', '98765 43210', '+91 98765-43210', '+919876543210', '919876543210', '098765 43210'])('%s → 10 digits', (v) => {
    expect(phoneField.parse(v)).toBe('9876543210');
  });
  test.each(['12345', '5876543210', '98765432101', 'abcdefghij'])('%s is refused with the "mobile" message', (v) => {
    const r = phoneField.safeParse(v);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('mobile');
  });
  test('the client cleans numbers the same way the server does', () => {
    expect(cleanPhone('91 98765 43210')).toBe('9876543210');
  });
});

describe('other fields', () => {
  test('names are trimmed and need two letters', () => {
    expect(nameField.parse('  Asha  ')).toBe('Asha');
    expect(nameField.safeParse('A').success).toBe(false);
  });
  test('email is optional but checked when given', () => {
    expect(emailField.safeParse('').success).toBe(true);
    expect(emailField.safeParse('a@b.in').success).toBe(true);
    expect(emailField.safeParse('not-an-email').success).toBe(false);
  });
});

describe('dates and times', () => {
  test('12-hour times', () => {
    expect(formatTime('00:30')).toBe('12:30 AM');
    expect(formatTime('10:30')).toBe('10:30 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('19:30')).toBe('7:30 PM');
  });
  test('today is in India time, as YYYY-MM-DD', () => {
    expect(todayIST()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayIST()).toBe(new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10));
  });
  test('dates do not shift a day in any timezone', () => {
    expect(formatDate('2026-12-20', 'en')).toContain('20');
    expect(formatDate('2026-12-20', 'en')).toContain('Sunday');
  });
});

test('request keys are UUIDs and unique', () => {
  const keys = new Set(Array.from({ length: 500 }, newRequestKey));
  expect(keys.size).toBe(500);
  for (const k of keys) expect(k).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
