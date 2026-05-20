import { describe, expect, it } from 'vitest';
import { formatUiString, INPUT_SCHEMAS } from './constants';

describe('formatUiString', () => {
  it('replaces placeholders when values exist', () => {
    expect(formatUiString('Hello {name}, qty {count}', { name: 'Ravi', count: 3 })).toBe('Hello Ravi, qty 3');
  });

  it('keeps unknown placeholders unchanged', () => {
    expect(formatUiString('Hello {name}, from {city}', { name: 'Ravi' })).toBe('Hello Ravi, from {city}');
  });
});

describe('INPUT_SCHEMAS.customer.upsertBody', () => {
  it('accepts 10-digit phone and normalizes lowercase customer type', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.parse({
      name: 'Cust',
      phone: '9876543210',
      type: 'borrower',
    });

    expect(parsed.type).toBe('BORROWER');
  });

  it('accepts phone with country code and normalizes to 10 digits', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.parse({
      name: 'Cust',
      phone: '+91 98765-43210',
      type: 'CASH',
    });

    expect(parsed.phone).toBe('9876543210');
  });

  it('applies default customer type when omitted', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.parse({
      name: 'Cust',
      phone: '9876543210',
    });

    expect(parsed.type).toBe('CASH');
  });

  it('rejects non 10-digit customer phone numbers', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.safeParse({
      name: 'Cust',
      phone: '12345',
      type: 'CASH',
    });

    expect(parsed.success).toBe(false);
  });

  it('rejects non-string customer type values', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.safeParse({
      name: 'Cust',
      phone: '9876543210',
      type: 123,
    });

    expect(parsed.success).toBe(false);
  });

  it('accepts empty photoUrl as optional input', () => {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.safeParse({
      name: 'Cust',
      phone: '9876543210',
      type: 'CASH',
      photoUrl: '',
    });

    expect(parsed.success).toBe(true);
  });
});

describe('INPUT_SCHEMAS.store.sellerProfilePutBody', () => {
  it('accepts relative logoUrl and trims whitespace', () => {
    const parsed = INPUT_SCHEMAS.store.sellerProfilePutBody.parse({
      storeName: 'new-rai',
      logoUrl: ' /uploads/logo.png ',
    });

    expect(parsed.logoUrl).toBe('/uploads/logo.png');
  });

  it('drops empty logoUrl to undefined', () => {
    const parsed = INPUT_SCHEMAS.store.sellerProfilePutBody.parse({
      storeName: 'new-rai',
      logoUrl: '   ',
    });

    expect(parsed.logoUrl).toBeUndefined();
  });
});
