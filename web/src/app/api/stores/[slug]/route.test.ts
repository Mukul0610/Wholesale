import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const userFindFirst = vi.fn();
const productFindMany = vi.fn();
const customerFindFirst = vi.fn();
const storeAccessLinkFindFirst = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findFirst: userFindFirst },
    product: { findMany: productFindMany },
    customer: { findFirst: customerFindFirst },
    storeAccessLink: { findFirst: storeAccessLinkFindFirst },
  },
}));

describe('api/stores/[slug]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forbids non-buyers', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    expect(res.status).toBe(403);
  });

  it('returns 404 when store not found', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    userFindFirst.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    expect(res.status).toBe(404);
  });

  it('returns 400 on invalid store slug', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/%20%20%20' } as never, { params: { slug: '   ' } } as never);
    expect(res.status).toBe(400);
  });

  it('public store returns base prices', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    userFindFirst.mockResolvedValue({
      id: 's1',
      name: 'Seller',
      storePublic: true,
      storeSlug: 'new-rai',
      storeDisplayName: 'New Rai',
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
        profitBorrow: 3,
        seller: { id: 's1', name: 'Seller', storePublic: true },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.products[0].price).toBe(10);
    expect(body.products[0].priceVisible).toBe(true);
    expect(body.products[0].priceMode).toBe('BASE');
  });

  it('private store uses customer access type markup', async () => {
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
    customerFindFirst.mockResolvedValue({ type: 'BORROWER' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(true);
    expect(body.products[0].price).toBe(17);
    expect(body.products[0].priceMode).toBe('BORROWER');
  });

  it('private store uses CASH markup when customer type is CASH', async () => {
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
    customerFindFirst.mockResolvedValue({ type: 'CASH' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(true);
    expect(body.products[0].price).toBe(12);
    expect(body.products[0].priceMode).toBe('CASH');
  });

  it('private store unlocks base price via token when customer access missing', async () => {
    const token = 'token1234';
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
    customerFindFirst.mockResolvedValue(null);
    storeAccessLinkFindFirst.mockResolvedValue({ token });
    const { GET } = await import('./route');
    const res = await GET(
      { url: `http://x/api/stores/new-rai?token=${token}` } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(true);
    expect(body.products[0].price).toBe(10);
    expect(body.products[0].priceMode).toBe('BASE');
  });

  it('allows non-buyer access when token is valid', async () => {
    const token = 'token1234';
    getAuthUser.mockResolvedValue({ role: 'SELLER', phone: '123' });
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
    customerFindFirst.mockResolvedValue(null);
    storeAccessLinkFindFirst.mockResolvedValue({ token });
    const { GET } = await import('./route');
    const res = await GET(
      { url: `http://x/api/stores/new-rai?token=${token}` } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.products[0].priceVisible).toBe(true);
    expect(customerFindFirst).not.toHaveBeenCalled();
  });

  it('private store hides prices when no access and no token', async () => {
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
    customerFindFirst.mockResolvedValue(null);
    storeAccessLinkFindFirst.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai' } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
  });

  it('private store hides prices when token is invalid', async () => {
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
    customerFindFirst.mockResolvedValue(null);
    storeAccessLinkFindFirst.mockResolvedValue({ token: 'short' });

    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai?token=short' } as never,
      { params: { slug: 'new-rai' } } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
  });

  it('returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    userFindFirst.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: { slug: 'new-rai' } } as never);
    expect(res.status).toBe(500);
  });
});
