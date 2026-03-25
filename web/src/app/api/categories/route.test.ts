import { describe, it, expect, vi, beforeEach } from 'vitest';

const findMany = vi.fn();
vi.mock('@/lib/prisma', () => ({
  prisma: { category: { findMany } },
}));

describe('api/categories GET', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns categories', async () => {
    findMany.mockResolvedValue([{ id: 'c1', name: 'Cat', _count: { products: 1 } }]);
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ categories: [{ id: 'c1', name: 'Cat', _count: { products: 1 } }] });
  });

  it('returns 500 on prisma error', async () => {
    findMany.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'Internal server error' });
  });
});
