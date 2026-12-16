import type { FieldPath } from 'react-hook-form';
import { z } from 'zod';
import { centreIds, type CentreId } from '../../config/business';
import { emailField, nameField, phoneField } from '../../lib/util';

/** Every field of the booking form. Error messages are keys into t.errors, so they follow the language. */
export const bookingSchema = z.object({
  centre: z.string().min(1, 'choose'),
  deviceType: z.string().min(1, 'choose'),
  brand: z.string().trim().min(1, 'required').max(60),
  model: z.string().trim().max(80),
  serialNumber: z.string().trim().max(80),
  service: z.string().min(1, 'choose'),
  problem: z.string().trim().min(5, 'problem').max(2000),
  warranty: z.enum(['unknown', 'yes', 'no']),
  date: z.string().min(1, 'choose'),
  time: z.string().min(1, 'choose'),
  name: nameField,
  phone: phoneField,
  email: emailField,
  notes: z.string().trim().max(1000),
  consent: z.literal(true, { error: 'consent' }),
});

/** What the form holds while typing (consent starts unticked). */
export type BookingInput = Omit<z.input<typeof bookingSchema>, 'consent'> & { consent: boolean };
/** What the form gives after validation. */
export type BookingValues = z.output<typeof bookingSchema>;

/** The five steps, in order, and the fields each one checks before moving on. */
export const STEPS = { centre: 0, device: 1, time: 2, details: 3, review: 4 } as const;
export const stepFields: FieldPath<BookingInput>[][] = [
  ['centre'],
  ['deviceType', 'brand', 'model', 'serialNumber', 'service', 'problem', 'warranty'],
  ['date', 'time'],
  ['name', 'phone', 'email', 'notes', 'consent'],
  [],
];

export const isCentre = (v: string | null): v is CentreId => centreIds.includes(v as CentreId);
