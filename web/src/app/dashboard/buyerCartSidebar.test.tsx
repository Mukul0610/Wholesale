import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BuyerCartSidebar } from './buyerCartSidebar';
import { UI_STRINGS } from '@/lib/constants';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

describe('BuyerCartSidebar', () => {
  it('renders empty cart state and closes', () => {
    const onClose = vi.fn();
    const { getByText } = render(
      <BuyerCartSidebar
        cart={[]}
        cartHasLockedPrice={false}
        cartTotal={0}
        onClose={onClose}
        onChangeQty={vi.fn()}
        onRemove={vi.fn()}
        onPlaceOrder={vi.fn()}
      />,
    );

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.closeButton));
    expect(onClose).toHaveBeenCalled();
    expect(getByText(BUYER_DASHBOARD_UI.cart.emptyTitle)).toBeTruthy();
  });

  it('renders populated cart and triggers actions', () => {
    const onChangeQty = vi.fn();
    const onRemove = vi.fn();
    const onPlaceOrder = vi.fn();

    const { getByText } = render(
      <BuyerCartSidebar
        cart={[
          {
            product: {
              id: 'p1',
              name: 'Prod 1',
              description: 'desc',
              price: 100,
              priceVisible: true,
              minOrder: 2,
              unit: 'piece',
              stock: 20,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: 'x' },
              seller: { id: 's1', name: 'Seller' },
            },
            quantity: 4,
          },
        ]}
        cartHasLockedPrice={false}
        cartTotal={400}
        onClose={vi.fn()}
        onChangeQty={onChangeQty}
        onRemove={onRemove}
        onPlaceOrder={onPlaceOrder}
      />,
    );

    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.decrement));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.increment));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.removeIcon));
    fireEvent.click(getByText(BUYER_DASHBOARD_UI.cart.placeOrder));

    expect(onChangeQty).toHaveBeenCalledWith('p1', -1);
    expect(onChangeQty).toHaveBeenCalledWith('p1', 1);
    expect(onRemove).toHaveBeenCalledWith('p1');
    expect(onPlaceOrder).toHaveBeenCalled();
    expect(getByText(BUYER_DASHBOARD_UI.cart.totalLabel)).toBeTruthy();
  });

  it('disables checkout for locked-price cart', () => {
    const { getByText } = render(
      <BuyerCartSidebar
        cart={[
          {
            product: {
              id: 'p2',
              name: 'Locked Prod',
              description: 'desc',
              price: 80,
              priceVisible: false,
              minOrder: 1,
              unit: 'piece',
              stock: 4,
              image: null,
              category: { id: 'c1', name: 'Cat', icon: 'x' },
              seller: { id: 's1', name: 'Seller' },
            },
            quantity: 1,
          },
        ]}
        cartHasLockedPrice
        cartTotal={0}
        onClose={vi.fn()}
        onChangeQty={vi.fn()}
        onRemove={vi.fn()}
        onPlaceOrder={vi.fn()}
      />,
    );

    expect(getByText(BUYER_DASHBOARD_UI.cart.lockedPrice)).toBeTruthy();
    expect(getByText(BUYER_DASHBOARD_UI.cart.removeLockedItemsHint)).toBeTruthy();
    expect(getByText(BUYER_DASHBOARD_UI.cart.placeOrder).hasAttribute('disabled')).toBe(true);
  });
});
