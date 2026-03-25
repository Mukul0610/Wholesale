import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const findUnique = vi.fn();
const findFirst = vi.fn();
const txUpdate = vi.fn();
const productDelete = vi.fn();
const deleteFromR2 = vi.fn();

const prisma = {
  product: {
    findUnique,
    delete: productDelete,
  },
  customer: { findFirst },
  $transaction: vi.fn(async (fn: (tx: { product: { update: typeof txUpdate } }) => Promise<unknown>) => fn({ product: { update: txUpdate } })),
};

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma }));
vi.mock('@/lib/r2', () => ({ deleteFromR2 }));

describe('api/products/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET returns 404 for missing product', async () => {
    getAuthUser.mockResolvedValue(null);
    findUnique.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(404);
  });

  it('GET returns raw product for seller', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER' });
    findUnique.mockResolvedValue({ id: 'p1', seller: { storePublic: false }, sellerId: 's1', price: 10, profitCash: 1, profitBorrow: 2 });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.product.id).toBe('p1');
  });

  it('GET masks price when private and buyer has no access', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    findUnique.mockResolvedValue({ id: 'p1', seller: { storePublic: false }, sellerId: 's1', price: 10, profitCash: 1, profitBorrow: 2 });
    findFirst.mockResolvedValue(null);
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p1' }) });
    const body = await res.json();
    expect(body.product.price).toBe(0);
    expect(body.product.priceVisible).toBe(false);
  });

  it('GET computes borrower price for private seller with access', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    findUnique.mockResolvedValue({ id: 'p1', seller: { storePublic: false }, sellerId: 's1', price: 10, profitCash: 1, profitBorrow: 2 });
    findFirst.mockResolvedValue({ type: 'BORROWER' });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p1' }) });
    const body = await res.json();
    expect(body.product.price).toBe(12);
    expect(body.product.priceVisible).toBe(true);
    expect(body.product.priceMode).toBe('BORROWER');
  });

  it('GET returns base price for public seller', async () => {
    getAuthUser.mockResolvedValue(null);
    findUnique.mockResolvedValue({ id: 'p2', seller: { storePublic: true }, sellerId: 's1', price: 40, profitCash: 2, profitBorrow: 3 });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p2' }) });
    const body = await res.json();
    expect(body.product.price).toBe(40);
    expect(body.product.priceMode).toBe('BASE');
  });

  it('GET hides price for private seller when buyer phone is missing', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '   ' });
    findUnique.mockResolvedValue({ id: 'p4', seller: { storePublic: false }, sellerId: 's1', price: 10, profitCash: 1, profitBorrow: 2 });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p4' }) });
    const body = await res.json();
    expect(body.product.price).toBe(0);
    expect(body.product.priceVisible).toBe(false);
  });

  it('GET computes CASH mode when private seller access is non-borrower', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', phone: '123' });
    findUnique.mockResolvedValue({ id: 'p3', seller: { storePublic: false }, sellerId: 's1', price: 10, profitCash: 4, profitBorrow: 8 });
    findFirst.mockResolvedValue({ type: 'CASH' });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ id: 'p3' }) });
    const body = await res.json();
    expect(body.product.price).toBe(14);
    expect(body.product.priceMode).toBe('CASH');
  });

  it('GET returns 500 on unexpected error', async () => {
    getAuthUser.mockResolvedValue(null);
    findUnique.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(500);
  });

  it('PUT enforces auth/ownership and updates in transaction', async () => {
    const { PUT } = await import('./route');

    getAuthUser.mockResolvedValue({ role: 'BUYER', userId: 'b1' });
    let res = await PUT({ json: vi.fn().mockResolvedValue({}) } as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(403);

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's2', variants: [] });
    res = await PUT({ json: vi.fn().mockResolvedValue({}) } as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(403);

    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1', variants: [] });
    txUpdate.mockResolvedValue({ id: 'p1' });
    res = await PUT({ json: vi.fn().mockResolvedValue({ name: 'P', variants: [{ name: 'V' }] }) } as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(200);
  });

  it('PUT returns 404 when product not found and 500 on errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValueOnce(null);
    const { PUT } = await import('./route');

    let res = await PUT({ json: vi.fn().mockResolvedValue({}) } as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(404);

    findUnique.mockRejectedValueOnce(new Error('boom'));
    res = await PUT({ json: vi.fn().mockResolvedValue({}) } as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(500);
  });

  it('PUT handles variant-disabled updates and nullable/undefined optional fields', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1', variants: [] });
    txUpdate.mockResolvedValue({ id: 'p1' });
    const { PUT } = await import('./route');

    const res = await PUT({
      json: vi.fn().mockResolvedValue({
        name: 10,
        sku: null,
        description: 11,
        price: '',
        profitCash: null,
        profitBorrow: 'abc',
        minOrder: '',
        unit: ' ',
        stock: '',
        image: '',
        images: 'bad',
        categoryId: 22,
        material: null,
        soleType: null,
        weight: null,
        origin: null,
        variants: null,
      }),
    } as never, { params: Promise.resolve({ id: 'p1' }) });

    expect(res.status).toBe(200);
    expect(txUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        sku: null,
        description: undefined,
        price: undefined,
        profitCash: null,
        profitBorrow: undefined,
        minOrder: undefined,
        unit: undefined,
        stock: undefined,
        images: undefined,
        categoryId: undefined,
        material: null,
        soleType: null,
        weight: null,
        origin: null,
        variants: undefined,
      }),
    }));
  });

  it('PUT uses image fallback and includes parsed variants when provided', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1', variants: [] });
    txUpdate.mockResolvedValue({ id: 'p1' });
    const { PUT } = await import('./route');

    const res = await PUT({
      json: vi.fn().mockResolvedValue({
        image: '',
        images: ['a.jpg', '  ', 2],
        variants: [{ name: 'Blue', stock: '3', image: 22, sizes: ['M', '', 1] }],
      }),
    } as never, { params: Promise.resolve({ id: 'p1' }) });

    expect(res.status).toBe(200);
    expect(txUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        image: 'a.jpg',
        images: ['a.jpg'],
        variants: expect.objectContaining({
          create: [{ name: 'Blue', stock: 3, image: null, sizes: ['M'] }],
        }),
      }),
    }));
  });

  it('PUT covers truthy optional fields and variant fallback values', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1', variants: [] });
    txUpdate.mockResolvedValue({ id: 'p1' });
    const { PUT } = await import('./route');

    const res = await PUT({
      json: vi.fn().mockResolvedValue({
        name: 'Name',
        sku: ' SKU-1 ',
        description: 'Desc',
        price: '12',
        profitCash: '2',
        profitBorrow: null,
        minOrder: '3',
        unit: 'piece',
        stock: '4',
        image: 'main.jpg',
        images: ['main.jpg'],
        categoryId: 'cat-1',
        material: 'Leather',
        soleType: 'Rubber',
        weight: '250g',
        origin: 'IN',
        variants: [{ name: 'Variant A' }],
      }),
    } as never, { params: Promise.resolve({ id: 'p1' }) });

    expect(res.status).toBe(200);
    expect(txUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        sku: 'SKU-1',
        description: 'Desc',
        price: 12,
        profitCash: 2,
        profitBorrow: null,
        minOrder: 3,
        unit: 'piece',
        stock: 4,
        image: 'main.jpg',
        images: ['main.jpg'],
        categoryId: 'cat-1',
        material: 'Leather',
        soleType: 'Rubber',
        weight: '250g',
        origin: 'IN',
        variants: {
          deleteMany: {},
          create: [{ name: 'Variant A', stock: 0, image: null, sizes: [] }],
        },
      }),
    }));
  });

  it('DELETE removes product and ignores r2 deletion errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1', image: 'a.jpg', images: ['a.jpg', 'b.jpg'], variants: [{ image: 'v1.jpg' }] });
    deleteFromR2.mockRejectedValue(new Error('r2 fail'));
    productDelete.mockResolvedValue({});
    const { DELETE } = await import('./route');

    const res = await DELETE({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(200);
    expect(productDelete).toHaveBeenCalledWith({ where: { id: 'p1' } });
  });

  it('DELETE enforces auth and ownership branches', async () => {
    const { DELETE } = await import('./route');

    getAuthUser.mockResolvedValue({ role: 'BUYER', userId: 'b1' });
    let res = await DELETE({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(403);

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValueOnce(null);
    res = await DELETE({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(404);

    findUnique.mockResolvedValueOnce({ id: 'p1', sellerId: 's2', image: null, images: [], variants: [] });
    res = await DELETE({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(403);
  });

  it('DELETE returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockRejectedValue(new Error('boom'));
    const { DELETE } = await import('./route');

    const res = await DELETE({} as never, { params: Promise.resolve({ id: 'p1' }) });
    expect(res.status).toBe(500);
  });

  it('DELETE attempts all unique image URLs and succeeds when r2 deletion works', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({
      id: 'p9',
      sellerId: 's1',
      image: 'main.jpg',
      images: ['main.jpg', 'other.jpg'],
      variants: [{ image: 'var.jpg' }, { image: null }],
    });
    deleteFromR2.mockResolvedValue(undefined);
    productDelete.mockResolvedValue({});
    const { DELETE } = await import('./route');

    const res = await DELETE({} as never, { params: Promise.resolve({ id: 'p9' }) });
    expect(res.status).toBe(200);
    expect(deleteFromR2).toHaveBeenCalledTimes(3);
    expect(deleteFromR2).toHaveBeenCalledWith('main.jpg');
    expect(deleteFromR2).toHaveBeenCalledWith('other.jpg');
    expect(deleteFromR2).toHaveBeenCalledWith('var.jpg');
  });

  it('DELETE handles undefined image arrays without calling r2 delete', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ id: 'p10', sellerId: 's1', image: null, images: undefined, variants: undefined });
    deleteFromR2.mockResolvedValue(undefined);
    productDelete.mockResolvedValue({});
    const { DELETE } = await import('./route');

    const res = await DELETE({} as never, { params: Promise.resolve({ id: 'p10' }) });
    expect(res.status).toBe(200);
    expect(deleteFromR2).not.toHaveBeenCalled();
  });
});
