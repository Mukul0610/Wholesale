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
  $transaction: vi.fn(
    async (fn: (tx: { product: { update: typeof txUpdate } }) => Promise<unknown>) =>
      fn({ product: { update: txUpdate } }),
  ),
};

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma }));
vi.mock('@/lib/r2', () => ({ deleteFromR2 }));

describe('api/products/[id] delete extras', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
