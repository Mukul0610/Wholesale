import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const findUnique = vi.fn();
const update = vi.fn();
vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique, update },
  },
}));

describe('api/seller/settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET forbids non-seller users', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('GET returns storePublic with fallback false', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue(null);
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ settings: { storePublic: false } });
  });

  it('GET returns storePublic true when seller record exists', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockResolvedValue({ storePublic: true });
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ settings: { storePublic: true } });
  });

  it('GET returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findUnique.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(500);
  });

  it('PUT updates seller settings', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    update.mockResolvedValue({ storePublic: true });
    const { PUT } = await import('./route');

    const req = { json: vi.fn().mockResolvedValue({ storePublic: 1 }) } as never;
    const res = await PUT(req);
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({
      where: { id: 's1' },
      data: { storePublic: true },
      select: { storePublic: true },
    });
  });

  it('PUT forbids non-seller users', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', userId: 'b1' });
    const { PUT } = await import('./route');
    const req = { json: vi.fn().mockResolvedValue({ storePublic: true }) } as never;

    const res = await PUT(req);
    expect(res.status).toBe(403);
  });

  it('PUT returns 500 on unexpected error', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    update.mockRejectedValue(new Error('boom'));
    const { PUT } = await import('./route');

    const req = { json: vi.fn().mockResolvedValue({ storePublic: false }) } as never;
    const res = await PUT(req);
    expect(res.status).toBe(500);
  });
});
