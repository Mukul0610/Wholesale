import type React from 'react';
import { render, waitFor } from '@testing-library/react';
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

describe('SellerDashboard edit route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    mockPathname = `${ROUTES.dashboardProducts}/p1`;
  });

  it('loads product details when opening edit route', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method || 'GET';
      if (url.startsWith('/api/products?')) {
        return { ok: true, json: async () => ({ products: [] }) };
      }
      if (url === '/api/orders' && method === 'GET') {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      if (url === '/api/customers' && method === 'GET') {
        return { ok: true, json: async () => ({ customers: [] }) };
      }
      if (url === '/api/products/p1' && method === 'GET') {
        return {
          ok: true,
          json: async () => ({
            product: {
              id: 'p1',
              name: 'Prod 1',
              price: 100,
              unit: 'piece',
              category: { id: 'c1', name: 'Cat' },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText } = render(
      <SellerDashboard
        user={{ userId: 's1', email: 's@example.com', name: 'Seller', role: 'SELLER' }}
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onLogout={vi.fn(async () => {})}
      />,
    );

    await findByText(SELLER_DASHBOARD_UI.products.basicInfoTitle);
    await waitFor(() => {
      expect(fetchMock.mock.calls.some((call) => call[0] === '/api/products/p1')).toBe(true);
    });
  });
});
