import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BuyerNavbar,
  BuyerOrdersSection,
  BuyerStoresSection,
  getRedirectPathAfterLogout,
} from './buyerDashboardSections';
import { ROUTES, UI_STRINGS } from '@/lib/constants';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    const { fill, alt, ...imgProps } = props;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ''} {...imgProps} />;
  },
}));

describe('buyerDashboardSections', () => {
  it('renders navbar and triggers all navigation actions', () => {
    const onTabChange = vi.fn();
    const onSwitchRole = vi.fn();
    const onLogout = vi.fn();

    const { getByText } = render(
      <BuyerNavbar
        activeTab="stores"
        user={{ userId: 'u1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }}
        switchingRole={false}
        onTabChange={onTabChange}
        onSwitchRole={onSwitchRole}
        onLogout={onLogout}
      />,
    );

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.storesTab));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.ordersTab));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.logout));

    expect(onTabChange).toHaveBeenCalledWith('stores');
    expect(onTabChange).toHaveBeenCalledWith('orders');
    expect(onSwitchRole).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });

  it('renders store section empty state', () => {
    const { getByText } = render(
      <BuyerStoresSection
        stores={[]}
        onOpenStore={vi.fn()}
      />,
    );

    expect(getByText(BUYER_DASHBOARD_UI.stores.emptyTitle)).toBeTruthy();
  });

  it('renders store cards and opens storefront', () => {
    const onOpenStore = vi.fn();

    const { getByText } = render(
      <BuyerStoresSection
        stores={[
          {
            sellerId: 's1',
            sellerName: 'Seller One',
            slug: 'seller-one',
            displayName: 'Seller One Store',
            description: 'Quality products',
            logoUrl: null,
            bannerUrl: null,
            productsCount: 8,
          },
        ]}
        onOpenStore={onOpenStore}
      />,
    );

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.stores.openStore));

    expect(getByText('Seller One Store')).toBeTruthy();
    expect(getByText('@seller-one')).toBeTruthy();
    expect(getByText('8 product(s)')).toBeTruthy();
    expect(onOpenStore).toHaveBeenCalledWith('seller-one');
  });

  it('renders store logo and fallback description', () => {
    const { getByAltText } = render(
      <BuyerStoresSection
        stores={[
          {
            sellerId: 's2',
            sellerName: 'Seller Two',
            slug: 'seller-two',
            displayName: null,
            description: null,
            logoUrl: '/logo.png',
            bannerUrl: null,
            productsCount: 2,
          },
        ]}
        onOpenStore={vi.fn()}
      />,
    );

    expect(getByAltText('Seller Two')).toBeTruthy();
  });

  it('renders orders table and empty state branches', () => {
    const empty = render(<BuyerOrdersSection orders={[]} />);
    expect(empty.getByText(BUYER_DASHBOARD_UI.orders.emptyTitle)).toBeTruthy();

    const filled = render(
      <BuyerOrdersSection
        orders={[
          {
            id: 'order-12345678',
            status: 'PENDING',
            total: 500,
            createdAt: '2026-01-01T00:00:00.000Z',
            items: [{ id: 'i1' } as never, { id: 'i2' } as never],
          } as never,
        ]}
      />,
    );

    expect(filled.getByText(BUYER_DASHBOARD_UI.orders.tableOrderId)).toBeTruthy();
    expect(filled.getByText('PENDING')).toBeTruthy();
  });

  it('returns login route redirect helper', () => {
    expect(getRedirectPathAfterLogout()).toBe(ROUTES.login);
  });
});
