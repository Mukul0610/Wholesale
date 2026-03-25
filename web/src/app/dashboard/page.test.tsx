import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from './page';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('./SellerApp', () => ({
  SellerApp: ({ initialUser }: { initialUser: { role: string } }) => <div>seller:{initialUser.role}</div>,
}));

vi.mock('./BuyerDashboard', () => ({
  BuyerDashboard: ({ initialUser }: { initialUser: { role: string } }) => <div>buyer:{initialUser.role}</div>,
}));

describe('dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('redirects to login when auth check fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ user: null }) }));
    render(<DashboardPage />);

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/login');
    });
  });

  it('renders seller app for seller users', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ user: { role: 'SELLER', userId: 's1' } }) }));
    const { findByText } = render(<DashboardPage />);

    await findByText('seller:SELLER');
  });

  it('renders buyer dashboard for non-seller users', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ user: { role: 'BUYER', userId: 'b1' } }) }));
    const { findByText } = render(<DashboardPage />);

    await findByText('buyer:BUYER');
  });
});
