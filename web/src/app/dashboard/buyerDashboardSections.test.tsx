import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BuyerNavbar,
  BuyerOrdersSection,
  BuyerProductsSection,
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
    const onOpenCart = vi.fn();
    const onSwitchRole = vi.fn();
    const onLogout = vi.fn();

    const { getByText } = render(
      <BuyerNavbar
        activeTab="products"
        cartCount={2}
        user={{ userId: 'u1', name: 'Buyer', role: 'BUYER', email: 'b@example.com' }}
        switchingRole={false}
        onTabChange={onTabChange}
        onOpenCart={onOpenCart}
        onSwitchRole={onSwitchRole}
        onLogout={onLogout}
      />,
    );

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.browseTab));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.ordersTab));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.cartButton));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.switchToSeller));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.nav.logout));

    expect(onTabChange).toHaveBeenCalledWith('products');
    expect(onTabChange).toHaveBeenCalledWith('orders');
    expect(onOpenCart).toHaveBeenCalled();
    expect(onSwitchRole).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });

  it('renders product section empty state', () => {
    const { getByText } = render(
      <BuyerProductsSection
        categories={[]}
        products={[]}
        search=""
        selectedCategory=""
        onSearchChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onAddToCart={vi.fn()}
      />,
    );

    expect(getByText(BUYER_DASHBOARD_UI.products.emptyTitle)).toBeTruthy();
  });

  it('renders product cards and handles filter/add actions', () => {
    const onSearchChange = vi.fn();
    const onCategoryChange = vi.fn();
    const onAddToCart = vi.fn();

    const { getByPlaceholderText, getByText } = render(
      <BuyerProductsSection
        categories={[{ id: 'c1', name: 'Cat', icon: '📦' }]}
        products={[
          {
            id: 'p1',
            name: 'Prod 1',
            description: 'd',
            price: 100,
            priceVisible: true,
            minOrder: 2,
            unit: 'piece',
            stock: 5,
            image: null,
            category: { id: 'c1', name: 'Cat', icon: '📦' },
            seller: { id: 's1', name: 'Seller' },
          },
          {
            id: 'p2',
            name: 'Locked',
            description: 'd',
            price: 100,
            priceVisible: false,
            minOrder: 1,
            unit: 'piece',
            stock: 5,
            image: null,
            category: { id: 'c1', name: 'Cat', icon: '📦' },
            seller: { id: 's1', name: 'Seller' },
          },
        ]}
        search=""
        selectedCategory=""
        onSearchChange={onSearchChange}
        onCategoryChange={onCategoryChange}
        onAddToCart={onAddToCart}
      />,
    );

    fireEvent.change(getByPlaceholderText(BUYER_DASHBOARD_UI.products.searchPlaceholder), {
      target: { value: 'rice' },
    });
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.products.allCategory));
    fireEvent.click(getByText('📦 Cat'));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.products.addToCart));

    expect(onSearchChange).toHaveBeenCalledWith('rice');
    expect(onCategoryChange).toHaveBeenCalledWith('');
    expect(onCategoryChange).toHaveBeenCalledWith('c1');
    expect(onAddToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
    expect(getByText(BUYER_DASHBOARD_UI.products.requestAccess).hasAttribute('disabled')).toBe(true);
  });

  it('renders product image branch and out-of-stock CTA branch', () => {
    const { getByText, getByAltText } = render(
      <BuyerProductsSection
        categories={[]}
        products={[
          {
            id: 'p3',
            name: 'With Image',
            description: 'd',
            price: 10,
            priceVisible: true,
            minOrder: 1,
            unit: 'piece',
            stock: 0,
            image: '/x.png',
            category: { id: 'c1', name: 'Cat', icon: '📦' },
            seller: { id: 's1', name: 'Seller' },
          },
        ]}
        search=""
        selectedCategory=""
        onSearchChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onAddToCart={vi.fn()}
      />,
    );

    expect(getByAltText('With Image')).toBeTruthy();
    expect(getByText(BUYER_DASHBOARD_UI.products.outOfStock)).toBeTruthy();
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
