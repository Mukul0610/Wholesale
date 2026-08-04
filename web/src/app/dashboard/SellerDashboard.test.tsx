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
  storeProfileSaveOk?: boolean;
  accessLinkCreateOk?: boolean;
  accessLinkRevokeOk?: boolean;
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
      return {
        ok: true,
        json: async () => ({
          orders: [{
            id: 'o1',
            total: 100,
            buyer: { name: 'Buyer 1' },
          }],
        }),
      };
    }

    if (url === '/api/customers' && method === 'GET') {
      return {
        ok: true,
        json: async () => ({ customers: [] }),
      };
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

  // eslint-disable-next-line complexity
  const handleCustomersAndSettings = (url: string, method: string): MockResponse | null => {
    const key = `${method} ${url}`;
    const successByKey: Record<string, boolean> = {
      'POST /api/upload': true,
      'POST /api/customers': options?.customerSaveOk ?? true,
      'PUT /api/customers/c1': options?.customerSaveOk ?? true,
      'GET /api/seller/settings': true,
      'PUT /api/seller/settings': options?.settingsSaveOk ?? true,
      'GET /api/seller/store': true,
      'PUT /api/seller/store': options?.storeProfileSaveOk ?? true,
      'POST /api/seller/store/access-links': options?.accessLinkCreateOk ?? true,
    };
    const successPayloadByKey: Record<string, unknown> = {
      'POST /api/upload': { url: 'https://example.com/customer.jpg' },
      'POST /api/customers': { id: 'c9' },
      'PUT /api/customers/c1': { id: 'c1' },
      'GET /api/seller/settings': { settings: { storePublic: false } },
      'PUT /api/seller/settings': { settings: { storePublic: true } },
      'GET /api/seller/store': { store: { slug: 'new-rai', displayName: 'New Rai', description: 'desc', logoUrl: 'https://example.com/shop-current.png' }, accessLinks: [{ token: 't1', createdAt: 'x', revokedAt: null }] },
      'PUT /api/seller/store': { store: { slug: 'new-rai', displayName: 'New Rai', description: 'desc', logoUrl: 'https://example.com/customer.jpg' } },
      'POST /api/seller/store/access-links': {
        accessLink: { token: 't2', createdAt: 'x', revokedAt: null },
      },
    };
    const errorPayloadByKey: Record<string, unknown> = {
      'POST /api/customers': { error: 'customer failed' },
      'PUT /api/seller/settings': { error: 'settings failed' },
      'PUT /api/seller/store': { error: 'profile failed' },
      'POST /api/seller/store/access-links': { error: 'create link failed' },
    };

    if (!(key in successByKey)) return null;
    return successByKey[key]
      ? { ok: true, json: async () => successPayloadByKey[key] }
      : { ok: false, json: async () => (errorPayloadByKey[key] || {}) };
  };

  const handleAccessLinkDelete = (url: string, method: string): MockResponse | null => {
    if (method !== 'DELETE' || !url.startsWith('/api/seller/store/access-links?')) {
      return null;
    }

    return options?.accessLinkRevokeOk ?? true
      ? { ok: true, json: async () => ({ ok: true }) }
      : { ok: false, json: async () => ({ error: 'revoke link failed' }) };
  };

  const resolve = async (url: string, init?: RequestInit): Promise<MockResponse> => {
    const method = init?.method || 'GET';

    const handlers = [handleCollections, handleAuthAndProducts, handleAccessLinkDelete, handleCustomersAndSettings];
    for (const handler of handlers) {
      const response = handler(url, method);
      if (response) return response;
    }

    return { ok: true, json: async () => ({}) };
  };

  return vi.fn(resolve);
}

describe('SellerDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.stubGlobal('confirm', vi.fn(() => true));
    mockPathname = ROUTES.dashboard;
  });

  it('renders dashboard and supports switch role + logout', async () => {
    const fetchMock = createFetchMock({ switchRoleOk: false });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });

    const onLogout = vi.fn(async () => {});
    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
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

  it('handles product list and add/edit route actions', async () => {
    mockPathname = ROUTES.dashboardProducts;
    vi.stubGlobal('fetch', createFetchMock({ deleteOk: true }));

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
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

  it('submits product editor and navigates back', async () => {
    mockPathname = ROUTES.dashboardProductsNew;
    vi.stubGlobal('fetch', createFetchMock({ productSaveOk: true }));

    const { findByText, getByText, getAllByText, getByPlaceholderText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.products.basicInfoTitle);
    // Step 1: fill name and description
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), { target: { value: 'New Product' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.descriptionPlaceholder), { target: { value: 'A great product' } });
    // Go to Step 2
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.nextStep));
    // Add a variation
    await findByText(SELLER_DASHBOARD_UI.products.step2Title);
    fireEvent.click(getAllByText(SELLER_DASHBOARD_UI.products.addVariation)[0]);
    // Fill variation price
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), { target: { value: '120' } });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));

    await waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.dashboardProducts));
  });

  it('saves customer and settings flows', async () => {
    mockPathname = ROUTES.dashboardCustomers;
    const fetchMock = createFetchMock({ customerSaveOk: true, settingsSaveOk: true });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getByText, getByPlaceholderText, rerender } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.customers.newClientProfileTitle);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText(SELLER_DASHBOARD_UI.customers.customerNameRequired);

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), { target: { value: 'Cust A' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.phonePlaceholder), { target: { value: '9999999999' } });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.customers.addressPlaceholder), { target: { value: 'Warehouse Road' } });
    fireEvent.change((document.querySelector('[data-testid="customer-photo-input"]') as HTMLInputElement), {
      target: { files: [new File(['x'], 'customer.png', { type: 'image/png' })] },
    });

    await waitFor(() => {
      const uploadCall = fetchMock.mock.calls.find(
        (call) => call[0] === '/api/upload' && call[1]?.method === 'POST',
      );
      expect(uploadCall).toBeTruthy();
    });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));
    await findByText(SELLER_DASHBOARD_UI.customers.successAdded);

    const customerPostCall = fetchMock.mock.calls.find(
      (call) => call[0] === '/api/customers' && call[1]?.method === 'POST',
    );
    expect(customerPostCall).toBeTruthy();
    const customerPayload = JSON.parse(String(customerPostCall?.[1]?.body));
    expect(customerPayload).toMatchObject({
      name: 'Cust A',
      phone: '9999999999',
      address: 'Warehouse Road',
      photoUrl: 'https://example.com/customer.jpg',
      type: 'CASH',
    });

    mockPathname = ROUTES.dashboardSettings;
    rerender(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.settings.storeSettings);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.publicMode));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveSettings));
    await findByText(SELLER_DASHBOARD_UI.settings.successSaved);

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.settings.storeNamePlaceholder), {
      target: { value: 'new-rai-2' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.settings.displayNamePlaceholder), {
      target: { value: 'New Rai 2' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.settings.descriptionPlaceholder), {
      target: { value: 'desc 2' },
    });

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveProfile));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.createAccessLink));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.revokeAccessLink));

    await findByText(SELLER_DASHBOARD_UI.settings.profileSaved);
  });

  it('shows store profile and access-link errors in settings', async () => {
    mockPathname = ROUTES.dashboardSettings;
    vi.stubGlobal('fetch', createFetchMock({
      storeProfileSaveOk: false,
      accessLinkCreateOk: false,
      accessLinkRevokeOk: false,
    }));

    const { findByText, getByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.settings.storeSettings);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.saveProfile));
    await findByText('profile failed');

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.createAccessLink));
    await findByText('create link failed');

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.settings.revokeAccessLink));
    await findByText('revoke link failed');
  });

});
