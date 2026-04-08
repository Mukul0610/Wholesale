import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const userFindUnique = vi.fn();
const userUpdate = vi.fn();
const storeAccessLinkFindMany = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: userFindUnique, update: userUpdate },
    storeAccessLink: { findMany: storeAccessLinkFindMany },
  },
}));

describe('api/seller/store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET forbids non-sellers', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    const { GET } = await import('./route');
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('GET returns store profile + access links', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userFindUnique.mockResolvedValue({
      storeSlug: 'new-rai',
      storeDisplayName: 'New Rai',
      storeDescription: 'desc',
      storeLogoUrl: 'https://cdn.example.com/shop.png',
      storeBannerUrl: null,
    });
    storeAccessLinkFindMany.mockResolvedValue([{ token: 't1', createdAt: 'x', revokedAt: null }]);
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      store: {
        slug: 'new-rai',
        displayName: 'New Rai',
        description: 'desc',
        logoUrl: 'https://cdn.example.com/shop.png',
        bannerUrl: null,
      },
      accessLinks: [{ token: 't1', createdAt: 'x', revokedAt: null }],
    });
  });

  it('GET returns null store fields when seller has no profile yet', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userFindUnique.mockResolvedValue(null);
    storeAccessLinkFindMany.mockResolvedValue([]);
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      store: { slug: null, displayName: null, description: null, logoUrl: null, bannerUrl: null },
      accessLinks: [],
    });
  });

  it('PUT forbids non-sellers and validates body', async () => {
    const { PUT } = await import('./route');

    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    let res = await PUT({ json: vi.fn().mockResolvedValue({}) } as never);
    expect(res.status).toBe(403);

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    res = await PUT({ json: vi.fn().mockResolvedValue({ storeName: '' }) } as never);
    expect(res.status).toBe(400);
  });

  it('PUT slugifies and updates seller store profile', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userUpdate.mockResolvedValue({
      storeSlug: 'my-store',
      storeDisplayName: 'My Store',
      storeDescription: null,
      storeLogoUrl: 'https://cdn.example.com/logo.png',
    });
    const { PUT } = await import('./route');

    const res = await PUT({ json: vi.fn().mockResolvedValue({ storeName: 'My Store' }) } as never);
    expect(res.status).toBe(200);
    expect(userUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 's1' },
      data: expect.objectContaining({ storeSlug: 'my-store' }),
    }));
  });

  it('PUT normalizes displayName/description in update data', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userUpdate
      .mockResolvedValueOnce({
        storeSlug: 'my-store',
        storeDisplayName: 'My Fancy',
        storeDescription: 'hi',
        storeLogoUrl: 'https://cdn.example.com/logo.png',
      })
      .mockResolvedValueOnce({
        storeSlug: 'my-store',
        storeDisplayName: 'My Store',
        storeDescription: null,
        storeLogoUrl: null,
      });
    const { PUT } = await import('./route');

    let res = await PUT({
      json: vi.fn().mockResolvedValue({ storeName: 'My Store', displayName: '  My Fancy  ', description: '  hi  ' }),
    } as never);
    expect(res.status).toBe(200);
    expect(userUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        storeSlug: 'my-store',
        storeDisplayName: 'My Fancy',
        storeDescription: 'hi',
        storeLogoUrl: null,
      }),
    }));

    res = await PUT({
      json: vi.fn().mockResolvedValue({
        storeName: 'My Store',
        displayName: '   ',
        description: '   ',
      }),
    } as never);
    expect(res.status).toBe(200);
    expect(userUpdate).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        storeSlug: 'my-store',
        storeDisplayName: 'My Store',
        storeDescription: null,
        storeLogoUrl: null,
      }),
    }));
  });

  it('PUT rejects store names that slugify to empty', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { PUT } = await import('./route');

    const res = await PUT({ json: vi.fn().mockResolvedValue({ storeName: '---' }) } as never);
    expect(res.status).toBe(400);
  });

  it('PUT returns 409 on unique store slug', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userUpdate.mockRejectedValueOnce({ code: 'P2002' });
    const { PUT } = await import('./route');

    const res = await PUT({ json: vi.fn().mockResolvedValue({ storeName: 'My Store' }) } as never);
    expect(res.status).toBe(409);
  });

  it('GET/PUT return 500 on unexpected errors', async () => {
    const { GET, PUT } = await import('./route');

    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    userFindUnique.mockRejectedValueOnce(new Error('boom'));
    let res = await GET();
    expect(res.status).toBe(500);

    userUpdate.mockRejectedValueOnce(new Error('boom'));
    res = await PUT({ json: vi.fn().mockResolvedValue({ storeName: 'My Store' }) } as never);
    expect(res.status).toBe(500);
  });
});
