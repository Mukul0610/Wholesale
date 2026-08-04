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
});
