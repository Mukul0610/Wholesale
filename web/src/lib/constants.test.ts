import { describe, expect, it } from 'vitest';
import { formatUiString } from './constants';

describe('formatUiString', () => {
  it('replaces placeholders when values exist', () => {
    expect(formatUiString('Hello {name}, qty {count}', { name: 'Ravi', count: 3 })).toBe('Hello Ravi, qty 3');
  });

  it('keeps unknown placeholders unchanged', () => {
    expect(formatUiString('Hello {name}, from {city}', { name: 'Ravi' })).toBe('Hello Ravi, from {city}');
  });
});
