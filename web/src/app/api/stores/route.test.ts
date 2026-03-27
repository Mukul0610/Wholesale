import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAuthUser = vi.fn();
const userFindMany = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findMany: userFindMany,
    },
  },
}));

describe('api/stores', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forbids non-buyers', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER' });

    const { GET } = await import('./route');
    const res = await GET();

    expect(res.status).toBe(403);
  });

  it('returns mapped stores for buyers', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    userFindMany.mockResolvedValue([
      {
        id: 's1',
        name: 'Seller One',
        storeSlug: 'seller-one',
        storeDisplayName: 'Seller One Store',
        storeDescription: 'Great products',
        storeLogoUrl: '/logo.png',
        storeBannerUrl: '/banner.png',
        _count: { products: 12 },
      },
    ]);

    const { GET } = await import('./route');
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.stores).toEqual([
      {
        sellerId: 's1',
        sellerName: 'Seller One',
        slug: 'seller-one',
        displayName: 'Seller One Store',
        description: 'Great products',
        logoUrl: '/logo.png',
        bannerUrl: '/banner.png',
        productsCount: 12,
      },
    ]);
  });

  it('returns store profiles even when profile owner role is BUYER', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    userFindMany.mockResolvedValue([
      {
        id: 's2',
        name: 'Mukul',
        role: 'BUYER',
        storeSlug: 'new-rai-footwear',
        storeDisplayName: 'New Rai Footwear',
        storeDescription: 'Shop profile',
        storeLogoUrl: null,
        storeBannerUrl: null,
        _count: { products: 1 },
      },
    ]);

    const { GET } = await import('./route');
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.stores).toEqual([
      {
        sellerId: 's2',
        sellerName: 'Mukul',
        slug: 'new-rai-footwear',
        displayName: 'New Rai Footwear',
        description: 'Shop profile',
        logoUrl: null,
        bannerUrl: null,
        productsCount: 1,
      },
    ]);
  });

  it('filters out null slugs defensively', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    userFindMany.mockResolvedValue([
      {
        id: 's2',
        name: 'Seller Two',
        storeSlug: null,
        storeDisplayName: null,
        storeDescription: null,
        storeLogoUrl: null,
        storeBannerUrl: null,
        _count: { products: 0 },
      },
    ]);

    const { GET } = await import('./route');
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.stores).toEqual([]);
  });

  it('returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    userFindMany.mockRejectedValue(new Error('boom'));

    const { GET } = await import('./route');
    const res = await GET();

    expect(res.status).toBe(500);
  });
});
