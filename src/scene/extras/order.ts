import { ticket } from '@/shared/copy';

export type Field = 'name' | 'email' | 'order';
export type Order = Record<Field | 'requests', string>;

/** In the order they appear on the ticket. */
export const required: Field[] = ['name', 'email', 'order'];

export function findErrors(order: Order) {
  const errors: Partial<Record<Field, string>> = {};
  for (const field of required) if (!order[field].trim()) errors[field] = ticket.missing;
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(order.email.trim())) errors.email = ticket.badEmail;
  return errors;
}
