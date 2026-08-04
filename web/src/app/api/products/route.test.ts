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

  it('GET returns products for buyer viewers without price alteration', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    productFindMany.mockResolvedValue([
      { id: 'p1', sellerId: 's1', price: 10, seller: { storePublic: false } },
      { id: 'p2', sellerId: 's2', price: 20, seller: { storePublic: true } },
    ]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    const body = await res.json();
    expect(body.products[0].price).toBe(10);
    expect(body.products[1].price).toBe(20);
  });

  it('GET returns products for anonymous viewers', async () => {
    getAuthUser.mockResolvedValue(null);
    productFindMany.mockResolvedValue([{ id: 'p5', sellerId: 's5', price: 10, seller: { storePublic: false } }]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/products' } as never);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.products[0].price).toBe(10);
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
          create: [{ name: 'V1', stock: 0, image: null, sizes: [], sku: null, price: null, minOrder: 1, unit: 'loose', targetAudience: null, sizeStart: null, sizeEnd: null }],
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
