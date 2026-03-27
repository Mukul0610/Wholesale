import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const create = vi.fn();
const updateMany = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    storeAccessLink: { create, updateMany },
  },
}));

describe('api/seller/store/access-links', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('POST forbids non-sellers', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    const { POST } = await import('./route');
    const res = await POST();
    expect(res.status).toBe(403);
  });

  it('POST creates a new token link', async () => {
    if (!globalThis.crypto?.getRandomValues) {
      vi.stubGlobal('crypto', {
        getRandomValues: (arr: Uint8Array) => {
          arr.fill(1);
          return arr;
        },
      });
    }

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockImplementation(async (args: unknown) => ({
      token: (args as { data: { token: string } }).data.token,
      createdAt: 'x',
      revokedAt: null,
    }));

    const { POST } = await import('./route');
    const res = await POST();
    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.accessLink.token).toEqual(expect.any(String));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ sellerId: 's1' }) }));
  });

  it('DELETE validates token and handles not found', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { DELETE } = await import('./route');

    let res = await DELETE({ url: 'http://x/api/seller/store/access-links' } as never);
    expect(res.status).toBe(400);

    updateMany.mockResolvedValue({ count: 0 });
    res = await DELETE({ url: 'http://x/api/seller/store/access-links?token=t1' } as never);
    expect(res.status).toBe(404);
  });

  it('DELETE revokes access link', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    updateMany.mockResolvedValue({ count: 1 });
    const { DELETE } = await import('./route');

    const res = await DELETE({ url: 'http://x/api/seller/store/access-links?token=t1' } as never);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it('POST/DELETE return 500 on unexpected errors', async () => {
    const { POST, DELETE } = await import('./route');

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockRejectedValueOnce(new Error('boom'));
    let res = await POST();
    expect(res.status).toBe(500);

    updateMany.mockRejectedValueOnce(new Error('boom'));
    res = await DELETE({ url: 'http://x/api/seller/store/access-links?token=t1' } as never);
    expect(res.status).toBe(500);
  });
});
