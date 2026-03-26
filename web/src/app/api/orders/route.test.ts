import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const orderFindMany = vi.fn();
const orderCreate = vi.fn();
const productFindUnique = vi.fn();
const productUpdate = vi.fn();
const customerFindFirst = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    order: { findMany: orderFindMany, create: orderCreate },
    product: { findUnique: productFindUnique, update: productUpdate },
    customer: { findFirst: customerFindFirst },
  },
}));

describe('api/orders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET requires auth', async () => {
    getAuthUser.mockResolvedValue(null);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/orders' } as never);
    expect(res.status).toBe(401);
  });

  it('GET applies buyer and status filter', async () => {
    getAuthUser.mockResolvedValue({ userId: 'b1', role: 'BUYER' });
    orderFindMany.mockResolvedValue([]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/orders?status=PENDING' } as never);
    expect(res.status).toBe(200);
    expect(orderFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { buyerId: 'b1', status: 'PENDING' } }));
  });

  it('GET applies seller relation filter', async () => {
    getAuthUser.mockResolvedValue({ userId: 's1', role: 'SELLER' });
    orderFindMany.mockResolvedValue([]);
    const { GET } = await import('./route');

    const res = await GET({ url: 'http://x/api/orders' } as never);
    expect(res.status).toBe(200);
    expect(orderFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { items: { some: { product: { sellerId: 's1' } } } } }));
  });

  it('POST forbids non-buyers and buyers without phone', async () => {
    const { POST } = await import('./route');

    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'SELLER' });
    let res = await POST({ json: vi.fn().mockResolvedValue({ items: [] }) } as never);
    expect(res.status).toBe(403);

    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '' });
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [] }) } as never);
    expect(res.status).toBe(400);

    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: 123 } as never);
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 1 }] }) } as never);
    expect(res.status).toBe(400);
  });

  it('POST validates order items and product constraints', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '123' });
    const { POST } = await import('./route');

    let res = await POST({ json: vi.fn().mockResolvedValue({ items: [] }) } as never);
    expect(res.status).toBe(400);

    productFindUnique.mockResolvedValueOnce(null);
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 1 }] }) } as never);
    expect(res.status).toBe(404);

    productFindUnique.mockResolvedValueOnce({ id: 'p1', name: 'P', minOrder: 2, stock: 10, price: 5, sellerId: 's1', seller: { storePublic: true }, profitCash: null, profitBorrow: null });
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 1 }] }) } as never);
    expect(res.status).toBe(400);

    productFindUnique.mockResolvedValueOnce({ id: 'p1', name: 'P', minOrder: 1, stock: 0, price: 5, sellerId: 's1', seller: { storePublic: true }, profitCash: null, profitBorrow: null });
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 1 }] }) } as never);
    expect(res.status).toBe(400);
  });

  it('POST blocks private seller without access', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '123' });
    productFindUnique.mockResolvedValue({ id: 'p1', name: 'P', minOrder: 1, stock: 10, price: 5, sellerId: 's1', seller: { storePublic: false }, profitCash: 1, profitBorrow: 2 });
    customerFindFirst.mockResolvedValue(null);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 2 }] }) } as never);
    expect(res.status).toBe(403);
  });

  it('POST creates order and decrements stock', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '123' });
    productFindUnique.mockResolvedValue({ id: 'p1', name: 'P', minOrder: 1, stock: 10, price: 5, sellerId: 's1', seller: { storePublic: true }, profitCash: 1, profitBorrow: 2 });
    orderCreate.mockResolvedValue({ id: 'o1' });
    productUpdate.mockResolvedValue({});
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 2 }] }) } as never);
    expect(res.status).toBe(201);
    expect(orderCreate).toHaveBeenCalled();
    expect(productUpdate).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { stock: { decrement: 2 } } });
  });

  it('POST applies private seller borrower pricing when access exists', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '123' });
    productFindUnique.mockResolvedValue({ id: 'p1', name: 'P', minOrder: 1, stock: 10, price: 5, sellerId: 's1', seller: { storePublic: false }, profitCash: 1, profitBorrow: 2 });
    customerFindFirst.mockResolvedValue({ type: 'BORROWER' });
    orderCreate.mockResolvedValue({ id: 'o2' });
    productUpdate.mockResolvedValue({});
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 2 }] }) } as never);
    expect(res.status).toBe(201);
    expect(orderCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ total: 14 }) }));
  });

  it('POST applies private seller cash pricing when access exists', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER', phone: '123' });
    productFindUnique.mockResolvedValue({ id: 'p1', name: 'P', minOrder: 1, stock: 10, price: 5, sellerId: 's1', seller: { storePublic: false }, profitCash: 1, profitBorrow: 2 });
    customerFindFirst.mockResolvedValue({ type: 'CASH' });
    orderCreate.mockResolvedValue({ id: 'o3' });
    productUpdate.mockResolvedValue({});
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 2 }] }) } as never);
    expect(res.status).toBe(201);
    expect(orderCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ total: 12 }) }));
  });

  it('returns 500 on GET/POST unexpected errors', async () => {
    const { GET, POST } = await import('./route');

    getAuthUser.mockResolvedValue({ userId: 'b1', role: 'BUYER', phone: '1' });
    orderFindMany.mockRejectedValueOnce(new Error('boom'));
    let res: Response = await GET({ url: 'http://x/api/orders' } as never);
    expect(res.status).toBe(500);

    productFindUnique.mockRejectedValueOnce(new Error('boom'));
    res = await POST({ json: vi.fn().mockResolvedValue({ items: [{ productId: 'p1', quantity: 1 }] }) } as never);
    expect(res.status).toBe(500);
  });
});
