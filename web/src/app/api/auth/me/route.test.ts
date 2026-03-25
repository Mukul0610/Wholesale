import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
vi.mock('@/lib/auth', () => ({ getAuthUser }));

describe('api/auth/me GET', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    getAuthUser.mockResolvedValue(null);
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ user: null });
  });

  it('returns user when authenticated', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER' });
    const { GET } = await import('./route');

    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ user: { userId: 'u1', role: 'BUYER' } });
  });
});
