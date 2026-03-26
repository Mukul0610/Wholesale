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

  it('loads products/categories and allows cart checkout flow', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) {
        return { ok: true, json: async () => ({ categories: [{ id: 'c1', name: 'Cat', icon: '📦', _count: { products: 1 } }] }) };
      }
      if (url.startsWith('/api/products?')) {
        return {
          ok: true,
          json: async () => ({
            products: [{
              id: 'p1',
              name: 'Prod 1',
              description: 'd',
              price: 100,
              priceVisible: true,
              minOrder: 2,
              unit: 'piece',
              stock: 10,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: '📦' },
              seller: { id: 's1', name: 'S1' },
            }],
          }),
        };
      }
      if (url === '/api/orders' && !init) {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      if (url === '/api/orders' && init?.method === 'POST') {
        return { ok: true, json: async () => ({ id: 'o1' }) };
      }
      if (url === '/api/auth/logout') {
        return { ok: true, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, queryByText, getByPlaceholderText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText(BUYER_DASHBOARD_UI.products.title);
    fireEvent.change(getByPlaceholderText(BUYER_DASHBOARD_UI.products.searchPlaceholder), { target: { value: 'Prod' } });

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.products.addToCart));
    await findByText(formatUiString(BUYER_DASHBOARD_UI.messages.cartAddedTemplate, { name: 'Prod 1' }));

    fireEvent.click(getByText(new RegExp(BUYER_DASHBOARD_UI.nav.cartButton)));
    await findByText(BUYER_DASHBOARD_UI.cart.title);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.placeOrder));

    await waitFor(() => expect(queryByText(BUYER_DASHBOARD_UI.cart.title)).toBeNull());
    await findByText(BUYER_DASHBOARD_UI.orders.title);
  });

  it('shows locked-price branch and supports role switch/logout', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) {
        return { ok: true, json: async () => ({ categories: [] }) };
      }
      if (url.startsWith('/api/products?')) {
        return {
          ok: true,
          json: async () => ({
            products: [{
              id: 'p2',
              name: 'Locked Prod',
              description: 'd',
              price: 100,
              priceVisible: false,
              minOrder: 1,
              unit: 'piece',
              stock: 10,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: '📦' },
              seller: { id: 's1', name: 'S1' },
            }],
          }),
        };
      }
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

    await findByText('Locked Prod');
    await findByText(BUYER_DASHBOARD_UI.products.requestAccess);

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));
    await findByText('switch failed');

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.logout));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  });

  it('handles role switch success path and redirects dashboard', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) return { ok: true, json: async () => ({ categories: [] }) };
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: [] }) };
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

    await findByText(BUYER_DASHBOARD_UI.products.emptyTitle);
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));

    await waitFor(() => {
      expect(window.location.href).toBe(ROUTES.dashboard);
      expect(getByText('SELLER')).toBeTruthy();
    });
  });

  it('covers cart controls and place-order error handling', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) {
        return { ok: true, json: async () => ({ categories: [{ id: 'c1', name: 'Cat', icon: '📦', _count: { products: 1 } }] }) };
      }
      if (url.startsWith('/api/products?')) {
        return {
          ok: true,
          json: async () => ({
            products: [{
              id: 'p3',
              name: 'Prod 3',
              description: 'd',
              price: 75,
              priceVisible: true,
              minOrder: 2,
              unit: 'piece',
              stock: 8,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: '📦' },
              seller: { id: 's1', name: 'S1' },
            }],
          }),
        };
      }
      if (url === '/api/orders' && !init) return { ok: true, json: async () => ({ orders: [] }) };
      if (url === '/api/orders' && init?.method === 'POST') {
        return { ok: false, json: async () => ({ error: 'order failed' }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, queryByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText('Prod 3');
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.products.addToCart));
    await findByText(formatUiString(BUYER_DASHBOARD_UI.messages.cartAddedTemplate, { name: 'Prod 3' }));

    fireEvent.click(getByText(new RegExp(BUYER_DASHBOARD_UI.nav.cartButton)));
    await findByText(BUYER_DASHBOARD_UI.cart.title);

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.increment));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.decrement));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.decrement));
    await findByText('2');

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.placeOrder));
    await findByText('order failed');

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.removeIcon));
    await findByText(BUYER_DASHBOARD_UI.cart.emptyTitle);

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.closeButton));
    await waitFor(() => expect(queryByText(BUYER_DASHBOARD_UI.cart.title)).toBeNull());
  });

  it('renders populated orders table and locked-cart checkout warning', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) return { ok: true, json: async () => ({ categories: [] }) };
      if (url.startsWith('/api/products?')) {
        return {
          ok: true,
          json: async () => ({
            products: [{
              id: 'p9',
              name: 'Locked',
              description: 'd',
              price: 50,
              priceVisible: false,
              minOrder: 1,
              unit: 'piece',
              stock: 5,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: '📦' },
              seller: { id: 's1', name: 'S1' },
            }],
          }),
        };
      }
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

    await findByText('Locked');
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.products.requestAccess));

    fireEvent.click(getByText(new RegExp(BUYER_DASHBOARD_UI.nav.cartButton)));
    await findByText(BUYER_DASHBOARD_UI.cart.emptyTitle);

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.ordersTab));
    await findByText(BUYER_DASHBOARD_UI.orders.tableOrderId);
    await findByText(formatUiString(BUYER_DASHBOARD_UI.orders.itemsCountTemplate, { count: 1 }));
    await findByText('CONFIRMED');
  });

});
