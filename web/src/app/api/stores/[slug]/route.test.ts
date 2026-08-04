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

describe('api/stores/[slug]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows anonymous viewers for public stores', async () => {
    getAuthUser.mockResolvedValue(null);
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
    productFindMany.mockResolvedValue([]);

    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: Promise.resolve({ slug: 'new-rai' }) } as never);
    expect(res.status).toBe(200);
  });

  it('returns 404 when store not found', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    userFindFirst.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: Promise.resolve({ slug: 'new-rai' }) } as never);
    expect(res.status).toBe(404);
  });

  it('returns 400 on invalid store slug', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/%20%20%20' } as never, { params: Promise.resolve({ slug: '   ' }) } as never);
    expect(res.status).toBe(400);
  });

  it('public store returns products and prices directly', async () => {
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
        seller: { id: 's1', name: 'Seller', storePublic: true },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: Promise.resolve({ slug: 'new-rai' }) } as never);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.products[0].price).toBe(10);
  });

  it('private store shows price when customer has access', async () => {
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
        seller: { id: 's1', name: 'Seller', storePublic: false },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    customerFindFirst.mockResolvedValue({ id: 'cust1' });
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: Promise.resolve({ slug: 'new-rai' }) } as never);
    const body = await res.json();
    expect(body.products[0].price).toBe(10);
  });

  it('private store hides prices for anonymous viewers', async () => {
    getAuthUser.mockResolvedValue(null);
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
        seller: { id: 's1', name: 'Seller', storePublic: false },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai' } as never,
      { params: Promise.resolve({ slug: 'new-rai' }) } as never,
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
    expect(customerFindFirst).not.toHaveBeenCalled();
  });

  it('private store hides prices when no access', async () => {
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
        seller: { id: 's1', name: 'Seller', storePublic: false },
        category: { id: 'c1', name: 'Cat' },
        variants: [],
      },
    ]);
    customerFindFirst.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET(
      { url: 'http://x/api/stores/new-rai' } as never,
      { params: Promise.resolve({ slug: 'new-rai' }) } as never,
    );
    const body = await res.json();
    expect(body.products[0].priceVisible).toBe(false);
    expect(body.products[0].price).toBe(0);
  });

  it('returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '1' });
    userFindFirst.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/stores/new-rai' } as never, { params: Promise.resolve({ slug: 'new-rai' }) } as never);
    expect(res.status).toBe(500);
  });
});
