import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const userFindFirst = vi.fn();
const productFindMany = vi.fn();
const customerFindFirst = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findFirst: userFindFirst },
    product: { findMany: productFindMany },
    customer: { findFirst: customerFindFirst },
  },
}));

describe('api/stores/[slug] private access', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('private store hides prices when buyer phone is blank', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '   ' });
    userFindFirst.mockResolvedValue({
      id: 's1',
      name: 'Seller',
      storePublic: false,
      storeSlug: 'new-rai',
      storeDisplayName: null,
      storeDescription: null,
      storeLogoUrl: null,
      storeBannerUrl: null,
    });
    productFindMany.mockResolvedValue([
      {
        id: 'p1',
        name: 'P1',
        price: 10,
        unit: 'piece',
        sellerId: 's1',
        profitCash: 2,
        profitBorrow: 7,
        seller: { id: 's1', name: 'Seller', storePublic: false },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);

    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai' } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
    expect(customerFindFirst).not.toHaveBeenCalled();
  });

  it('private store hides prices when access type is unrecognized', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    userFindFirst.mockResolvedValue({
      id: 's1',
      name: 'Seller',
      storePublic: false,
      storeSlug: 'new-rai',
      storeDisplayName: null,
      storeDescription: null,
      storeLogoUrl: null,
      storeBannerUrl: null,
    });
    productFindMany.mockResolvedValue([
      {
        id: 'p1',
        name: 'P1',
        price: 10,
        unit: 'piece',
        sellerId: 's1',
        profitCash: 2,
        profitBorrow: 7,
        seller: { id: 's1', name: 'Seller', storePublic: false },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    customerFindFirst.mockResolvedValue({ type: 'UNKNOWN' });

    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai' } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
  });
});
