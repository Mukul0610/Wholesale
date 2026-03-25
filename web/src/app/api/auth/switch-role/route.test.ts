import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const signToken = vi.fn();
vi.mock('@/lib/auth', () => ({ getAuthUser, signToken }));

describe('api/auth/switch-role POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signToken.mockReturnValue('tok-1');
  });

  it('returns 401 when unauthenticated', async () => {
    getAuthUser.mockResolvedValue(null);
    const { POST } = await import('./route');

    const res = await POST();
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('switches SELLER to BUYER and sets cookie token', async () => {
    getAuthUser.mockResolvedValue({ userId: 's1', email: 's@x.com', phone: '123', role: 'SELLER', name: 'S' });
    const { POST } = await import('./route');

    const res = await POST();
    expect(res.status).toBe(200);
    expect(signToken).toHaveBeenCalledWith({ userId: 's1', email: 's@x.com', phone: '123', role: 'BUYER', name: 'S' });
    const payload = await res.json();
    expect(payload.user.role).toBe('BUYER');
    expect(payload.token).toBe('tok-1');
    expect(res.headers.get('set-cookie') || '').toContain('token=tok-1');
  });

  it('switches BUYER to SELLER', async () => {
    getAuthUser.mockResolvedValue({ userId: 'b1', email: 'b@x.com', phone: '123', role: 'BUYER', name: 'B' });
    const { POST } = await import('./route');

    const res = await POST();
    const payload = await res.json();
    expect(payload.user.role).toBe('SELLER');
  });
});
