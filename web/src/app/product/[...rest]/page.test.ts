import { describe, expect, it, vi } from 'vitest';

const redirect = vi.fn();

vi.mock('next/navigation', () => ({
  redirect,
}));

describe('product/[...rest] page', () => {
  it('redirects to the last segment', async () => {
    const { default: LegacyProductCatchAll } = await import('./page');

    await LegacyProductCatchAll({ params: Promise.resolve({ rest: ['legacy', 'p1'] }) });
    expect(redirect).toHaveBeenCalledWith('/product/p1');
  });

  it('returns null when there are no segments', async () => {
    const { default: LegacyProductCatchAll } = await import('./page');

    const result = await LegacyProductCatchAll({ params: Promise.resolve({ rest: [] }) });
    expect(result).toBeNull();
  });
});
