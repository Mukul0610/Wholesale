import type React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerDashboard } from './SellerDashboard';
import { ROUTES, UI_STRINGS } from '@/lib/constants';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

const push = vi.fn();
let mockPathname: string = ROUTES.dashboard;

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

function createFetchMock(options?: {
  switchRoleOk?: boolean;
  productSaveOk?: boolean;
  settingsSaveOk?: boolean;
  customerSaveOk?: boolean;
  deleteOk?: boolean;
}) {
  type MockResponse = { ok: boolean; json: () => Promise<unknown> };

  const handleCollections = (url: string, method: string): MockResponse | null => {
    if (url.startsWith('/api/products?')) {
      return {
        ok: true,
        json: async () => ({
          products: [{
            id: 'p1',
            name: 'Prod 1',
            price: 100,
            unit: 'piece',
            category: { id: 'c1', name: 'Cat' },
          }],
        }),
      };
    }

    if (url === '/api/orders' && method === 'GET') {
      return { ok: true, json: async () => ({ orders: [] }) };
    }

    if (url === '/api/customers' && method === 'GET') {
      return { ok: true, json: async () => ({ customers: [] }) };
    }

    return null;
  };

  const handleAuthAndProducts = (url: string, method: string): MockResponse | null => {
    const key = `${method} ${url}`;
    const successByKey: Record<string, boolean> = {
      'POST /api/auth/switch-role': options?.switchRoleOk ?? true,
      'POST /api/products': options?.productSaveOk ?? true,
      'DELETE /api/products/p1': options?.deleteOk ?? true,
    };
    const successPayloadByKey: Record<string, unknown> = {
      'POST /api/auth/switch-role': { user: { role: 'BUYER' } },
      'POST /api/products': { id: 'p9' },
      'DELETE /api/products/p1': {},
    };
    const errorPayloadByKey: Record<string, unknown> = {
      'POST /api/auth/switch-role': { error: 'switch failed' },
      'POST /api/products': { error: 'save failed' },
      'DELETE /api/products/p1': { error: 'delete failed' },
    };

    if (!(key in successByKey)) return null;
    return successByKey[key]
      ? { ok: true, json: async () => successPayloadByKey[key] }
      : { ok: false, json: async () => errorPayloadByKey[key] };
  };

  const handleCustomerAndSettingsMutations = (url: string, method: string): MockResponse | null => {
    const key = `${method} ${url}`;
    const successByKey: Record<string, boolean> = {
      'POST /api/customers': options?.customerSaveOk ?? true,
      'PUT /api/seller/settings': options?.settingsSaveOk ?? true,
    };
    const successPayloadByKey: Record<string, unknown> = {
      'POST /api/customers': { id: 'c9' },
      'PUT /api/seller/settings': { settings: { storePublic: true } },
    };
    const errorPayloadByKey: Record<string, unknown> = {
      'POST /api/customers': { error: 'customer failed' },
      'PUT /api/seller/settings': { error: 'settings failed' },
    };

    if (!(key in successByKey)) return null;
    return successByKey[key]
      ? { ok: true, json: async () => successPayloadByKey[key] }
      : { ok: false, json: async () => errorPayloadByKey[key] };
  };

  const handleProductById = (url: string, method: string): MockResponse | null => {
    if (url === '/api/products/p9' && method === 'GET') {
      return {
        ok: true,
        json: async () => ({
          product: {
            id: 'p9',
            name: 'Edit Me',
            description: 'd',
            price: 90,
            minOrder: 1,
            unit: 'piece',
            stock: 2,
            image: null,
            category: { id: 'c1', name: 'Cat', icon: 'x' },
            seller: { id: 's1', name: 'Seller' },
          },
        }),
      };
    }

    if (url === '/api/products/p9' && method === 'PUT') {
      return { ok: true, json: async () => ({ id: 'p9' }) };
    }

    return null;
  };

  const handleSettingsGet = (url: string, method: string): MockResponse | null => {
    if (url === '/api/seller/settings' && method === 'GET') {
      return { ok: true, json: async () => ({ settings: { storePublic: false } }) };
    }

    return null;
  };

  const resolve = async (url: string, init?: RequestInit): Promise<MockResponse> => {
    const method = init?.method || 'GET';
    const handlers = [
      handleCollections,
      handleAuthAndProducts,
      handleCustomerAndSettingsMutations,
      handleProductById,
      handleSettingsGet,
    ];
    for (const handler of handlers) {
      const response = handler(url, method);
      if (response) return response;
    }

    return { ok: true, json: async () => ({}) };
  };

  return vi.fn(resolve);
}

describe('SellerDashboard branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.stubGlobal('confirm', vi.fn(() => true));
    mockPathname = ROUTES.dashboard;
  });

  it('handles switch-role success and save/delete error branches', async () => {
    mockPathname = ROUTES.dashboardProducts;
    const fetchMock = createFetchMock({ switchRoleOk: true, productSaveOk: false, deleteOk: false });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });

    const { findByText, getByText, rerender, getByPlaceholderText, getAllByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText('Prod 1');
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.switchToBuyer));
    await waitFor(() => expect(window.location.href).toBe(ROUTES.dashboard));

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));
    await findByText(SELLER_DASHBOARD_UI.products.fallbackDeleteError);

    mockPathname = ROUTES.dashboardProductsNew;
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.products.basicInfoTitle);
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), {
      target: { value: 'Prod X' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.descriptionPlaceholder), {
      target: { value: 'Desc' },
    });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.nextStep));

    const addVariationBtns = getAllByText(SELLER_DASHBOARD_UI.products.addVariation);
    fireEvent.click(addVariationBtns[0]);

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), {
      target: { value: '100' },
    });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));
    await findByText('save failed');
  });

  it('handles customer/settings save failures and no-op delete confirmation', async () => {
    const confirmMock = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmMock);
    mockPathname = ROUTES.dashboardCustomers;
    vi.stubGlobal('fetch', createFetchMock({ customerSaveOk: false, settingsSaveOk: false }));

    const { findByText, getByText, rerender, getByPlaceholderText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.customers.newClientProfileTitle);
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), {
      target: { value: 'Name' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.phonePlaceholder), {
      target: { value: '9876543210' },
    });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText('customer failed');

    mockPathname = ROUTES.dashboardSettings;
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.settings.storeSettings);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveSettings));
    await findByText('settings failed');

    mockPathname = ROUTES.dashboardProducts;
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );
    await findByText('Prod 1');
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));

    expect(confirmMock).toHaveBeenCalled();
  });

  it('loads route product by id and saves update path', async () => {
    mockPathname = `${ROUTES.dashboardProducts}/p9`;
    vi.stubGlobal('fetch', createFetchMock());

    const { findByText, getByText, getByDisplayValue } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.products.basicInfoTitle);
    expect(getByDisplayValue('Edit Me')).toBeTruthy();

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.nextStep));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));
    await findByText(SELLER_DASHBOARD_UI.products.successUpdated);
  });

  it('uses cached products when editing route product', async () => {
    mockPathname = `${ROUTES.dashboardProducts}/p1`;
    vi.stubGlobal('fetch', createFetchMock());

    const { findByText, queryByDisplayValue } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.products.basicInfoTitle);
    await waitFor(() => {
      expect(queryByDisplayValue('Prod 1')).toBeTruthy();
    });
  });

  it('shows fallback message when customer save throws non-Error', async () => {
    mockPathname = ROUTES.dashboardCustomers;
    const baseFetch = createFetchMock();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/customers' && init?.method === 'POST') throw { reason: 'bad' };
      return baseFetch(url, init);
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, getByPlaceholderText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.customers.newClientProfileTitle);
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), {
      target: { value: 'Customer Z' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.phonePlaceholder), {
      target: { value: '9876543210' },
    });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));

    await findByText(SELLER_DASHBOARD_UI.customers.fallbackSaveError);
  });

  it('shows fallback message when settings save throws non-Error', async () => {
    mockPathname = ROUTES.dashboardSettings;
    const baseFetch = createFetchMock();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/seller/settings' && init?.method === 'PUT') throw { reason: 'bad' };
      return baseFetch(url, init);
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.settings.storeSettings);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveSettings));

    await findByText(SELLER_DASHBOARD_UI.settings.fallbackSaveError);
  });
});
