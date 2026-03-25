import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BuyerDashboard } from './BuyerDashboard';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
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

    await findByText('Browse Products');
    fireEvent.change(getByPlaceholderText('Search products...'), { target: { value: 'Prod' } });

    fireEvent.click(getByText('🛒 Add to Cart'));
    await findByText('Prod 1 added to cart');

    fireEvent.click(getByText(/🛒 Cart/));
    await findByText(/Shopping Cart/i);
    fireEvent.click(getByText('Place Order'));

    await waitFor(() => expect(queryByText('Shopping Cart')).toBeNull());
    await findByText('My Orders');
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
    await findByText('Request Access');

    fireEvent.click(getByText('Switch to Seller'));
    await findByText('switch failed');

    fireEvent.click(getByText('Logout'));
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

    await findByText('No products found');
    fireEvent.click(getByText('Switch to Seller'));

    await waitFor(() => {
      expect(window.location.href).toBe('/dashboard');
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
    fireEvent.click(getByText('🛒 Add to Cart'));
    await findByText('Prod 3 added to cart');

    fireEvent.click(getByText(/🛒 Cart/));
    await findByText('🛒 Shopping Cart');

    fireEvent.click(getByText('+'));
    fireEvent.click(getByText('−'));
    fireEvent.click(getByText('−'));
    await findByText('2');

    fireEvent.click(getByText('Place Order'));
    await findByText('order failed');

    fireEvent.click(getByText('🗑️'));
    await findByText('Your cart is empty');

    fireEvent.click(getByText('✕'));
    await waitFor(() => expect(queryByText('🛒 Shopping Cart')).toBeNull());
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
    fireEvent.click(getByText('Request Access'));

    fireEvent.click(getByText(/🛒 Cart/));
    await findByText('Your cart is empty');

    fireEvent.click(getByText('📋 Orders'));
    await findByText('Order ID');
    await findByText('1 item(s)');
    await findByText('CONFIRMED');
  });
});
