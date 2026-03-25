import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerDashboard } from './SellerDashboard';

const push = vi.fn();
let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => mockPathname,
}));

const baseProducts = [{
  id: 'p1',
  name: 'Prod 1',
  sku: 'SKU-1',
  description: 'desc',
  price: 100,
  minOrder: 2,
  unit: 'pairs',
  stock: 10,
  image: null,
  images: [],
  variants: [],
  category: { id: 'c1', name: 'Cat', icon: '📦' },
  seller: { id: 's1', name: 'Seller' },
}];

const baseOrders = [{
  id: 'o1',
  status: 'PENDING',
  total: 100,
  createdAt: '2026-01-01T00:00:00.000Z',
  buyer: { id: 'b1', name: 'Buyer', email: 'b@example.com' },
  items: [],
}];

const baseCustomers = [{
  id: 'c1',
  name: 'Customer 1',
  phone: '123',
  address: 'A',
  type: 'CASH' as const,
  photoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
}];

function mockFetch(overrides?: {
  switchRoleOk?: boolean;
  saveSettingsOk?: boolean;
  saveProductOk?: boolean;
  saveCustomerOk?: boolean;
}) {
  return vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: baseProducts }) };
    if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
    if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: baseCustomers }) };
    if (url.startsWith('/api/products/') && !init) return { ok: true, json: async () => ({ product: baseProducts[0] }) };
    if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };

    if (url === '/api/auth/switch-role' && init?.method === 'POST') {
      const ok = overrides?.switchRoleOk ?? true;
      return ok ? { ok: true, json: async () => ({ user: { role: 'BUYER' } }) } : { ok: false, json: async () => ({ error: 'switch failed' }) };
    }

    if (url === '/api/seller/settings' && init?.method === 'PUT') {
      const ok = overrides?.saveSettingsOk ?? true;
      return ok ? { ok: true, json: async () => ({ settings: { storePublic: true } }) } : { ok: false, json: async () => ({ error: 'settings failed' }) };
    }

    if ((url === '/api/products' || url.startsWith('/api/products/')) && (init?.method === 'POST' || init?.method === 'PUT')) {
      const ok = overrides?.saveProductOk ?? true;
      return ok ? { ok: true, json: async () => ({ id: 'p9' }) } : { ok: false, json: async () => ({ error: 'save failed' }) };
    }

    if (url.startsWith('/api/products/') && init?.method === 'DELETE') {
      return { ok: true, json: async () => ({}) };
    }

    if (url === '/api/customers' && init?.method === 'POST') {
      const ok = overrides?.saveCustomerOk ?? true;
      return ok ? { ok: true, json: async () => ({ id: 'c9' }) } : { ok: false, json: async () => ({ error: 'customer failed' }) };
    }

    if (url === '/api/upload' && init?.method === 'POST') {
      return { ok: true, json: async () => ({ url: 'https://cdn/img.jpg' }) };
    }

    return { ok: true, json: async () => ({}) };
  });
}

describe('SellerDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    mockPathname = '/dashboard';
    vi.stubGlobal('confirm', vi.fn(() => true));
    vi.stubGlobal('prompt', vi.fn(() => 'EU 40'));
  });

  it('renders dashboard and supports switch-role + logout actions', async () => {
    const fetchMock = mockFetch({ switchRoleOk: false });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });

    const onLogout = vi.fn(async () => {});
    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={onLogout}
      />,
    );

    await findByText('Total Products');
    fireEvent.click(getByText('Switch to Buyer'));
    await findByText('switch failed');

    fireEvent.click(getByText('Logout'));
    await waitFor(() => expect(onLogout).toHaveBeenCalled());
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('handles product list actions and edit route transition', async () => {
    mockPathname = '/dashboard/products';
    vi.stubGlobal('fetch', mockFetch());

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText('Prod 1');
    fireEvent.click(getByText('+ Add Product'));
    fireEvent.click(getByText('✏️ Edit'));
    fireEvent.click(getByText('🗑️'));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/dashboard/products/new');
      expect(push).toHaveBeenCalledWith('/dashboard/products/p1');
    });
  });

  it('submits product form in edit mode and navigates back to list', async () => {
    mockPathname = '/dashboard/products/new';
    vi.stubGlobal('fetch', mockFetch({ saveProductOk: true }));

    const { findByText, getByText, getByPlaceholderText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(/Basic Information/i);
    fireEvent.change(getByPlaceholderText('e.g. Heritage Leather Chelsea Boot'), { target: { value: 'New Product' } });
    fireEvent.change(getByPlaceholderText('45.00'), { target: { value: '120' } });

    fireEvent.click(getByText('Save & Publish'));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard/products'));
  });

  it('handles customers and settings flows', async () => {
    const fetchMock = mockFetch({ saveCustomerOk: true, saveSettingsOk: true });
    vi.stubGlobal('fetch', fetchMock);

    mockPathname = '/dashboard/customers';
    const { findByText, getByText, getByPlaceholderText, rerender } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(/Add New Customer/i);
    fireEvent.click(getByText('Save Customer'));
    await findByText('Customer name is required');

    fireEvent.change(getByPlaceholderText('e.g. Ravi Traders'), { target: { value: 'Cust A' } });
    fireEvent.click(getByText('Save Customer'));
    await findByText('Customer added!');

    mockPathname = '/dashboard/settings';
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(/Store Settings/i);
    fireEvent.click(getByText('PUBLIC'));
    fireEvent.click(getByText('Save Settings'));
    await findByText('Settings saved');
  });
});
