import type React from 'react';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerApp } from './SellerApp';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
}));

vi.mock('./SellerDashboard', () => ({
  SellerDashboard: ({
    user,
    categories,
    onLogout,
  }: {
    user: { role: string };
    categories: Array<{ id: string }>;
    onLogout: () => Promise<void>;
  }) => (
    <div>
      <div>dashboard:{user.role}:{categories.length}</div>
      <button type="button" onClick={() => void onLogout()}>logout</button>
    </div>
  ),
}));

describe('SellerApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('uses initial seller and loads categories', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ categories: [{ id: 'c1' }] }) });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText } = render(<SellerApp initialUser={{ userId: 's1', email: 's@x.com', name: 'S', role: 'SELLER' }} />);
    await findByText('dashboard:SELLER:1');
  });

  it('logs out through handler and redirects to login', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/logout') {
        return { ok: true, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({ categories: [{ id: 'c1' }] }) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText } = render(<SellerApp initialUser={{ userId: 's1', email: 's@x.com', name: 'S', role: 'SELLER' }} />);
    const button = await findByText('logout');
    button.click();

    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  });

  it('redirects to login when /me request fails without initial user', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ user: null }) });
    vi.stubGlobal('fetch', fetchMock);

    render(<SellerApp />);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  });

  it('replaces route when authenticated non-seller user loads app', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/me') {
        return { ok: true, json: async () => ({ user: { userId: 'b1', role: 'BUYER', email: 'b@x.com', name: 'B' } }) };
      }
      return { ok: true, json: async () => ({ categories: [] }) };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<SellerApp />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
  });
});
