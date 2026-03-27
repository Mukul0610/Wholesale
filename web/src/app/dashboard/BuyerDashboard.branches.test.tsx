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

  it('opens different store profiles from buyer dashboard', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/stores') {
        return {
          ok: true,
          json: async () => ({
            stores: [
              {
                sellerId: 's1',
                sellerName: 'Seller One',
                slug: 'seller-one',
                displayName: 'Seller One Store',
                description: null,
                logoUrl: null,
                bannerUrl: null,
                productsCount: 10,
              },
              {
                sellerId: 's2',
                sellerName: 'Seller Two',
                slug: 'seller-two',
                displayName: null,
                description: 'Top quality',
                logoUrl: '/logo.png',
                bannerUrl: null,
                productsCount: 7,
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

    await findByText('Seller One Store');
    await findByText('Seller Two');
    await findByText(BUYER_DASHBOARD_UI.stores.defaultDescription);
    await findByText('Top quality');

    const openStoreButtons = getAllByText(BUYER_DASHBOARD_UI.stores.openStore);
    fireEvent.click(openStoreButtons[0]);
    fireEvent.click(openStoreButtons[1]);

    expect(push).toHaveBeenCalledWith('/store/seller-one');
    expect(push).toHaveBeenCalledWith('/store/seller-two');
    expect(getByText(BUYER_DASHBOARD_UI.nav.storesTab)).toBeTruthy();
  });
});
