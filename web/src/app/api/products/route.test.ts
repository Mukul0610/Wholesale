import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const productFindMany = vi.fn();
const productCreate = vi.fn();
const customerFindMany = vi.fn();
const categoryUpsert = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findMany: productFindMany, create: productCreate },
    customer: { findMany: customerFindMany },
    category: { upsert: categoryUpsert },
  },
}));

describe('api/products', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET returns seller raw products', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER' });
    productFindMany.mockResolvedValue([{ id: 'p1' }]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products?category=c1&search=a&sellerId=s1' } as never);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ products: [{ id: 'p1' }] });
  });

  it('GET sanitizes prices for non-seller viewers', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    productFindMany.mockResolvedValue([
      { id: 'p1', sellerId: 's1', price: 10, profitCash: 2, profitBorrow: 3, seller: { storePublic: false } },
      { id: 'p2', sellerId: 's2', price: 20, profitCash: 1, profitBorrow: 1, seller: { storePublic: true } },
    ]);
    customerFindMany.mockResolvedValue([{ sellerId: 's1', type: 'CASH' }]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    const body = await res.json();
    expect(body.products[0].price).toBe(12);
    expect(body.products[0].priceVisible).toBe(true);
    expect(body.products[1].price).toBe(20);
    expect(body.products[1].priceMode).toBe('BASE');
  });

  it('GET hides private seller price when access is missing', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    productFindMany.mockResolvedValue([{ id: 'p3', sellerId: 's3', price: 20, profitCash: 1, profitBorrow: 2, seller: { storePublic: false } }]);
    customerFindMany.mockResolvedValue([]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    const body = await res.json();
    expect(body.products[0].price).toBe(0);
    expect(body.products[0].priceVisible).toBe(false);
  });

  it('GET applies BORROWER markup for private seller access', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    productFindMany.mockResolvedValue([{ id: 'p4', sellerId: 's4', price: 50, profitCash: 2, profitBorrow: 7, seller: { storePublic: false } }]);
    customerFindMany.mockResolvedValue([{ sellerId: 's4', type: 'BORROWER' }]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    const body = await res.json();
    expect(body.products[0].price).toBe(57);
    expect(body.products[0].priceMode).toBe('BORROWER');
  });

  it('GET skips access lookup for anonymous viewers', async () => {
    getAuthUser.mockResolvedValue(null);
    productFindMany.mockResolvedValue([{ id: 'p5', sellerId: 's5', price: 10, profitCash: 1, profitBorrow: 1, seller: { storePublic: false } }]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    expect(res.status).toBe(200);
    expect(customerFindMany).not.toHaveBeenCalled();
  });

  it('GET returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue(null);
    productFindMany.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET({ url: 'http://x/api/products' } as never);
    expect(res.status).toBe(500);
  });

  it('POST requires seller role', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({}) } as never);
    expect(res.status).toBe(403);
  });

  it('POST validates required and invalid price', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');

    let res = await POST({ json: vi.fn().mockResolvedValue({ name: '', price: '' }) } as never);
    expect(res.status).toBe(400);

    res = await POST({ json: vi.fn().mockResolvedValue({ name: 'P', price: 'abc' }) } as never);
    expect(res.status).toBe(400);
  });

  it('POST upserts uncategorized when category missing and creates product', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    categoryUpsert.mockResolvedValue({ id: 'cat-u' });
    productCreate.mockResolvedValue({ id: 'p1' });
    const { POST } = await import('./route');

    const res = await POST({
      json: vi.fn().mockResolvedValue({
        name: 'P',
        price: '10',
        images: ['a.jpg'],
        variants: [{ name: 'Red', stock: '5', sizes: ['M'] }],
      }),
    } as never);

    expect(res.status).toBe(201);
    expect(categoryUpsert).toHaveBeenCalled();
    expect(productCreate).toHaveBeenCalled();
  });

  it('POST uses provided category, defaults optional fields, and handles non-array variants', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    productCreate.mockResolvedValue({ id: 'p2' });
    const { POST } = await import('./route');

    const res = await POST({
      json: vi.fn().mockResolvedValue({
        name: 'P2',
        price: 20,
        categoryId: 'cat-1',
        sku: '',
        description: 1,
        unit: '',
        stock: '',
        minOrder: '',
        image: '',
        images: 'bad',
        variants: 'bad',
        material: '',
        soleType: '',
        weight: '',
        origin: '',
      }),
    } as never);

    expect(res.status).toBe(201);
    expect(categoryUpsert).not.toHaveBeenCalled();
    expect(productCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        categoryId: 'cat-1',
        sku: null,
        description: '',
        unit: 'piece',
        stock: 0,
        minOrder: 1,
        image: null,
        images: [],
        variants: undefined,
      }),
    }));
  });

  it('POST parses numeric optional values and nullable fields', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    productCreate.mockResolvedValue({ id: 'p3' });
    const { POST } = await import('./route');

    const res = await POST({
      json: vi.fn().mockResolvedValue({
        name: 'P3',
        price: '30.5',
        categoryId: 'cat-1',
        profitCash: null,
        profitBorrow: null,
        minOrder: '2',
        stock: '5',
        material: ' m ',
        soleType: ' s ',
        weight: ' w ',
        origin: ' o ',
      }),
    } as never);

    expect(res.status).toBe(201);
    expect(productCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        price: 30.5,
        minOrder: 2,
        stock: 5,
        material: 'm',
        soleType: 's',
        weight: 'w',
        origin: 'o',
      }),
    }));
  });

  it('POST maps variant defaults and non-empty unit branch', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    productCreate.mockResolvedValue({ id: 'p4' });
    const { POST } = await import('./route');

    const res = await POST({
      json: vi.fn().mockResolvedValue({
        name: 'P4',
        price: '9',
        categoryId: 'cat-1',
        unit: 'kg',
        variants: [{ name: 'V1' }],
      }),
    } as never);

    expect(res.status).toBe(201);
    expect(productCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        unit: 'kg',
        variants: {
          create: [{ name: 'V1', stock: 0, image: null, sizes: [] }],
        },
      }),
    }));
  });

  it('POST returns 500 on unexpected error', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    productCreate.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'P', price: '1', categoryId: 'c1' }) } as never);
    expect(res.status).toBe(500);
  });
});
