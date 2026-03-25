import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAuthUser = vi.fn();
const redirect = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('next/navigation', () => ({ redirect }));

describe('home page redirect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects authenticated users to dashboard', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    const { default: HomePage } = await import('./page');
    await HomePage();
    expect(redirect).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects anonymous users to login', async () => {
    getAuthUser.mockResolvedValue(null);
    const { default: HomePage } = await import('./page');
    await HomePage();
    expect(redirect).toHaveBeenCalledWith('/login');
  });
});
