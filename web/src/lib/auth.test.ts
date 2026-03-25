import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookiesGet = vi.fn();
const headersGet = vi.fn();

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: cookiesGet }),
  headers: async () => ({ get: headersGet }),
}));

describe('auth', () => {
  beforeEach(() => {
    cookiesGet.mockReset();
    headersGet.mockReset();
  });

  it('signs and verifies token', async () => {
    const { signToken, verifyToken } = await import('./auth');
    const token = signToken({ userId: 'u1', role: 'BUYER', name: 'Buyer', email: 'a@b.com' });

    const payload = verifyToken(token);
    expect(payload?.userId).toBe('u1');
    expect(payload?.role).toBe('BUYER');
  });

  it('returns null for invalid token', async () => {
    const { verifyToken } = await import('./auth');
    expect(verifyToken('invalid')).toBeNull();
  });

  it('reads user from token cookie first', async () => {
    const { signToken, getAuthUser } = await import('./auth');
    const token = signToken({ userId: 'u2', role: 'SELLER', name: 'Seller' });

    cookiesGet.mockReturnValue({ value: token });
    const user = await getAuthUser();

    expect(user?.userId).toBe('u2');
    expect(headersGet).not.toHaveBeenCalled();
  });

  it('falls back to bearer header when cookie is missing', async () => {
    const { signToken, getAuthUser } = await import('./auth');
    const token = signToken({ userId: 'u3', role: 'BUYER', name: 'Buyer' });

    cookiesGet.mockReturnValue(undefined);
    headersGet.mockImplementation((key: string) => {
      if (key === 'authorization') return `Bearer ${token}`;
      return null;
    });

    const user = await getAuthUser();
    expect(user?.userId).toBe('u3');
  });

  it('returns null when no auth credentials are present', async () => {
    const { getAuthUser } = await import('./auth');

    cookiesGet.mockReturnValue(undefined);
    headersGet.mockReturnValue(undefined);

    await expect(getAuthUser()).resolves.toBeNull();
  });
});
