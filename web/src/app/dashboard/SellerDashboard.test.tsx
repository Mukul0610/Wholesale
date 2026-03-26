import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerDashboard } from './SellerDashboard';
import { ROUTES, UI_STRINGS } from '@/lib/constants';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

const push = vi.fn();
let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => mockPathname,
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    const { fill, alt, ...imgProps } = props;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ''} {...imgProps} />;
  },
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

    await findByText(SELLER_DASHBOARD_UI.products.totalProducts);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.switchToBuyer));
    await findByText('switch failed');

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.logout));
    await waitFor(() => expect(onLogout).toHaveBeenCalled());
    expect(push).toHaveBeenCalledWith(ROUTES.login);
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
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addProduct));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.edit));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(ROUTES.dashboardProductsNew);
      expect(push).toHaveBeenCalledWith(`${ROUTES.dashboardProducts}/p1`);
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

    await findByText(new RegExp(SELLER_DASHBOARD_UI.products.basicInfoTitle));
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), { target: { value: 'New Product' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), { target: { value: '120' } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));

    await waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.dashboardProducts));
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

    await findByText(new RegExp(SELLER_DASHBOARD_UI.customers.addNewTitle));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText(SELLER_DASHBOARD_UI.customers.customerNameRequired);

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), { target: { value: 'Cust A' } });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText(SELLER_DASHBOARD_UI.customers.successAdded);

    mockPathname = '/dashboard/settings';
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.settings.storeSettings));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.publicMode));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveSettings));
    await findByText(SELLER_DASHBOARD_UI.settings.successSaved);
  });

  it('renders reports section and supports switch-role success redirect', async () => {
    mockPathname = '/dashboard/reports';
    vi.stubGlobal('fetch', mockFetch({ switchRoleOk: true }));
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.reports.notImplemented);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.switchToBuyer));
    await waitFor(() => expect(window.location.href).toBe(ROUTES.dashboard));
  });

  it('handles delete cancel branch and settings error branch', async () => {
    mockPathname = '/dashboard/products';
    vi.stubGlobal('confirm', vi.fn(() => false));
    const fetchMock = mockFetch({ saveSettingsOk: false });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, rerender } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText('Prod 1');
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));
    expect(fetchMock).not.toHaveBeenCalledWith('/api/products/p1', expect.objectContaining({ method: 'DELETE' }));

    mockPathname = '/dashboard/settings';
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.settings.storeSettings));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveSettings));
    await findByText('settings failed');
  });

  it('covers product editor image/variant interactions and upload failure branch', async () => {
    mockPathname = '/dashboard/products/new';

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: baseProducts }) };
      if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
      if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: baseCustomers }) };
      if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
      if (url === '/api/upload' && init?.method === 'POST') return { ok: false, json: async () => ({ error: 'upload failed' }) };
      if (url === '/api/products' && init?.method === 'POST') return { ok: true, json: async () => ({ id: 'p9' }) };
      return { ok: true, json: async () => ({}) };
    });

    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:preview'),
    } as unknown as typeof URL);

    const { findByText, getByText, getByPlaceholderText, container } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.products.basicInfoTitle));
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), { target: { value: 'Draft Product' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), { target: { value: '150' } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addArticle));
    await findByText(SELLER_DASHBOARD_UI.products.variantSizesLabel);

    const variantName = getByPlaceholderText(SELLER_DASHBOARD_UI.products.variantNamePlaceholder);
    fireEvent.change(variantName, { target: { value: 'Tan' } });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addSize));
    await findByText('EU 40 ×');
    fireEvent.click(getByText('EU 40 ×'));

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['abc'], 'test.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));
    await findByText('upload failed');

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.remove));
    await findByText(SELLER_DASHBOARD_UI.products.emptyVariants);
  });

  it('covers customer empty-state, borrower toggle, photo upload, and reset/cancel actions', async () => {
    mockPathname = '/dashboard/customers';

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: baseProducts }) };
      if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
      if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: [] }) };
      if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
      if (url === '/api/upload' && init?.method === 'POST') return { ok: true, json: async () => ({ url: 'https://cdn/customer.jpg' }) };
      if (url === '/api/customers' && init?.method === 'POST') return { ok: true, json: async () => ({ id: 'c2' }) };
      return { ok: true, json: async () => ({}) };
    });

    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:customer-preview'),
    } as unknown as typeof URL);

    const { findByText, getByText, getByPlaceholderText, container } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.customers.emptyList);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.borrower));

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), { target: { value: 'Trader B' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.phonePlaceholder), { target: { value: '+911234567890' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.addressPlaceholder), { target: { value: 'Sector 1' } });

    const uploadInput = container.querySelector('.customer-photo input[type="file"]') as HTMLInputElement;
    const photo = new File(['bin'], 'cust.png', { type: 'image/png' });
    fireEvent.change(uploadInput, { target: { files: [photo] } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText(SELLER_DASHBOARD_UI.customers.successAdded);

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.reset));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.cancel));
  });

  it('covers customer save error and product delete error branches', async () => {
    mockPathname = '/dashboard/customers';
    vi.stubGlobal('fetch', mockFetch({ saveCustomerOk: false }));

    const { findByText, getByText, getByPlaceholderText, rerender } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.customers.addNewTitle));
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), { target: { value: 'Error Cust' } });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText('customer failed');

    mockPathname = '/dashboard/products';
    const deleteFailFetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: baseProducts }) };
      if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
      if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: baseCustomers }) };
      if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
      if (url.startsWith('/api/products/') && init?.method === 'DELETE') return { ok: false, json: async () => ({ error: 'del failed' }) };
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', deleteFailFetch);

    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText('Prod 1');
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));
    await findByText(SELLER_DASHBOARD_UI.products.fallbackDeleteError);
  });

  it('covers variant image upload and variant payload mapping on save', async () => {
    mockPathname = '/dashboard/products/new';

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: baseProducts }) };
      if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
      if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: baseCustomers }) };
      if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
      if (url === '/api/upload' && init?.method === 'POST') return { ok: true, json: async () => ({ url: 'https://cdn/variant.jpg' }) };
      if (url === '/api/products' && init?.method === 'POST') return { ok: true, json: async () => ({ id: 'p11' }) };
      return { ok: true, json: async () => ({}) };
    });

    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:variant-preview'),
    } as unknown as typeof URL);

    const { findByText, getByText, getByPlaceholderText, container } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.products.basicInfoTitle));
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), { target: { value: 'Variant Product' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), { target: { value: '210' } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addArticle));
    await findByText(SELLER_DASHBOARD_UI.products.variantSizesLabel);
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.variantNamePlaceholder), { target: { value: 'Blue' } });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addSize));

    const fileInputs = Array.from(container.querySelectorAll('input[type="file"]')) as HTMLInputElement[];
    const variantInput = fileInputs[fileInputs.length - 1];
    const variantFile = new File(['variant'], 'variant.png', { type: 'image/png' });
    fireEvent.change(variantInput, { target: { files: [variantFile] } });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));
    await waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.dashboardProducts));
  });

  it('covers edit-mode save with existing image urls and non-uploaded variants', async () => {
    mockPathname = '/dashboard/products/p1';

    const richProduct = {
      ...baseProducts[0],
      image: 'https://cdn/primary.jpg',
      images: ['https://cdn/primary.jpg', 'https://cdn/extra.jpg'],
      variants: [{ id: 'v1', name: 'Black', stock: 5, image: null, sizes: ['EU 41'] }],
    };

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/products?')) return { ok: true, json: async () => ({ products: [richProduct] }) };
      if (url.startsWith('/api/products/') && !init) return { ok: true, json: async () => ({ product: richProduct }) };
      if (url === '/api/orders') return { ok: true, json: async () => ({ orders: baseOrders }) };
      if (url === '/api/customers' && !init) return { ok: true, json: async () => ({ customers: baseCustomers }) };
      if (url === '/api/seller/settings' && !init) return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
      if (url === '/api/products/p1' && init?.method === 'PUT') return { ok: true, json: async () => ({ id: 'p1' }) };
      return { ok: true, json: async () => ({}) };
    });

    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(new RegExp(SELLER_DASHBOARD_UI.header.editProduct));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));
    await waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.dashboardProducts));
  });
});
