import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BuyerDashboard } from './BuyerDashboard';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    const { fill, alt, ...imgProps } = props;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ''} {...imgProps} />;
  },
}));

describe('BuyerDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads stores and opens selected storefront', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') {
        return {
          ok: true,
          json: async () => ({
            stores: [{
              sellerId: 's1',
              sellerName: 'Seller One',
              slug: 'seller-one',
              displayName: 'Seller One Store',
              description: 'Quality products',
              logoUrl: null,
              bannerUrl: null,
              productsCount: 5,
            }],
          }),
        };
      }
      if (url === '/api/orders' && !init) {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      if (url === '/api/auth/logout') {
        return { ok: true, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, queryByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.stores.title);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.stores.openStore));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/store/seller-one'));

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.ordersTab));
    await findByText(BUYER_DASHBOARD_UI.orders.title);
    expect(queryByText(BUYER_DASHBOARD_UI.stores.title)).toBeNull();
  });

  it('supports role switch error and logout paths', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') return { ok: true, json: async () => ({ stores: [] }) };
      if (url === '/api/orders' && !init) {
        return {
          ok: true,
          json: async () => ({
            orders: [{ id: 'o1', status: 'PENDING', total: 100, createdAt: '2026-01-01T00:00:00.000Z', items: [] }],
          }),
        };
      }
      if (url === '/api/auth/switch-role') {
        return { ok: false, json: async () => ({ error: 'switch failed' }) };
      }
      if (url === '/api/auth/logout') {
        return { ok: true, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    const { findByText, getByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.stores.emptyTitle);

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));
    await findByText('switch failed');

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.logout));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  });

  it('handles role switch success path and redirects dashboard', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') return { ok: true, json: async () => ({ stores: [] }) };
      if (url === '/api/orders' && !init) return { ok: true, json: async () => ({ orders: [] }) };
      if (url === '/api/auth/switch-role') {
        return {
          ok: true,
          json: async () => ({ user: { userId: 'b1', name: 'Buyer', role: 'SELLER', email: 'b@example.com' } }),
        };
      }
      if (url === '/api/auth/logout') return { ok: true, json: async () => ({}) };
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    const { findByText, getByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.stores.emptyTitle);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));

    await waitFor(() => {
      expect(window.location.href).toBe(ROUTES.dashboard);
      expect(getByText('SELLER')).toBeTruthy();
    });
  });

  it('falls back to default switch-role error for non-Error throws', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') return { ok: true, json: async () => ({ stores: [] }) };
      if (url === '/api/orders' && !init) return { ok: true, json: async () => ({ orders: [] }) };
      if (url === '/api/auth/switch-role') throw 'boom';
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });

    const { findByText, getByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.stores.emptyTitle);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));
    await findByText(BUYER_DASHBOARD_UI.messages.fallbackSwitchRoleError);
  });

  it('renders populated orders table', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') return { ok: true, json: async () => ({ stores: [] }) };
      if (url === '/api/orders' && !init) {
        return {
          ok: true,
          json: async () => ({
            orders: [{ id: 'order-12345678', status: 'CONFIRMED', total: 420, createdAt: '2026-01-01T00:00:00.000Z', items: [{ id: 'i1' }] }],
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.nav.ordersTab);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.ordersTab));
    await findByText(BUYER_DASHBOARD_UI.orders.tableOrderId);
    await findByText(formatUiString(BUYER_DASHBOARD_UI.orders.itemsCountTemplate, { count: 1 }));
    await findByText('CONFIRMED');
  });

});
