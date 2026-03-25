import { describe, it, expect } from 'vitest';

describe('api/auth/logout POST', () => {
  it('clears token cookie', async () => {
    const { POST } = await import('./route');
    const res = await POST();

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ message: 'Logged out' });
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie).toContain('token=;');
    expect(setCookie).toContain('Max-Age=0');
    expect(setCookie).toContain('HttpOnly');
  });
});
