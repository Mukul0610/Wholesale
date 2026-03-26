import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BuyerDashboard } from './BuyerDashboard';
import { UI_STRINGS } from '@/lib/constants';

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

describe('BuyerDashboard branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('covers existing-item map branch and non-target qty branch', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/categories')) {
        return {
          ok: true,
          json: async () => ({ categories: [{ id: 'c1', name: 'Cat', icon: '📦', _count: { products: 2 } }] }),
        };
      }
      if (url.startsWith('/api/products?')) {
        return {
          ok: true,
          json: async () => ({
            products: [
              {
                id: 'p1',
                name: 'Prod 1',
                description: 'd',
                price: 50,
                priceVisible: true,
                minOrder: 1,
                unit: 'piece',
                stock: 10,
                image: null,
                category: { id: 'c1', name: 'Cat', icon: '📦' },
                seller: { id: 's1', name: 'S1' },
              },
              {
                id: 'p2',
                name: 'Prod 2',
                description: 'd',
                price: 70,
                priceVisible: true,
                minOrder: 2,
                unit: 'piece',
                stock: 10,
                image: null,
                category: { id: 'c1', name: 'Cat', icon: '📦' },
                seller: { id: 's1', name: 'S1' },
              },
            ],
          }),
        };
      }
      if (url === '/api/orders' && !init) {
        return { ok: true, json: async () => ({ orders: [] }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { findByText, getAllByText, getByText } = render(
      <BuyerDashboard initialUser={{ userId: 'b1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }} />,
    );

    await findByText('Prod 1');
    await findByText('Prod 2');

    const addButtons = getAllByText(BUYER_DASHBOARD_UI.products.addToCart);
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);
    fireEvent.click(addButtons[0]);

    fireEvent.click(getByText(new RegExp(BUYER_DASHBOARD_UI.nav.cartButton)));
    await findByText(BUYER_DASHBOARD_UI.cart.title);

    const decrementButtons = getAllByText(BUYER_DASHBOARD_UI.cart.decrement);
    fireEvent.click(decrementButtons[0]);

    expect(getAllByText('1').length).toBeGreaterThan(0);
    expect(getAllByText('2').length).toBeGreaterThan(0);
  });
});
