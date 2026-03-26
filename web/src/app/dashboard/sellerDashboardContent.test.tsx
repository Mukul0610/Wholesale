import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SellerDashboardContent } from './sellerDashboardContent';
import { ROUTES, UI_STRINGS } from '@/lib/constants';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

function createBaseProps() {
  return {
    section: 'dashboard' as const,
    productView: 'list' as const,
    products: [
      {
        id: 'p1',
        name: 'Prod 1',
        description: 'd',
        price: 100,
        minOrder: 1,
        unit: 'piece',
        stock: 10,
        image: null,
        category: { id: 'c1', name: 'Cat', icon: 'x' },
        seller: { id: 's1', name: 'Seller' },
      },
    ],
    orders: [
      {
        id: 'o1',
        status: 'PENDING',
        total: 100,
        createdAt: '2026-01-01T00:00:00.000Z',
        buyer: { id: 'b1', name: 'Buyer 1', email: 'b@example.com' },
        items: [],
      },
    ],
    customers: [],
    categories: [{ id: 'c1', name: 'Cat', icon: 'x' }],
    message: { type: '' as const, text: '' },
    switchingRole: false,
    savingProduct: false,
    savingCustomer: false,
    savingSettings: false,
    storePublic: false,
    productForm: { name: 'Prod 1', price: '100', categoryId: 'c1' },
    onSetProductForm: vi.fn(),
    customerName: '',
    onSetCustomerName: vi.fn(),
    onSetCustomerType: vi.fn(),
    onSetStorePublic: vi.fn(),
    onNavigate: vi.fn(),
    onSwitchRole: vi.fn(),
    onLogout: vi.fn(),
    onSaveProduct: vi.fn(),
    onDeleteProduct: vi.fn(),
    onSaveCustomer: vi.fn(),
    onSaveSettings: vi.fn(),
  };
}

describe('SellerDashboardContent', () => {
  it('renders dashboard section and navbar actions', () => {
    const props = createBaseProps();
    const { getByText } = render(<SellerDashboardContent {...props} />);

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.dashboard));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.products));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.orders));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.customers));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.settings));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.switchToBuyer));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.logout));

    expect(props.onNavigate).toHaveBeenCalledWith(ROUTES.dashboard);
    expect(props.onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProducts);
    expect(props.onSwitchRole).toHaveBeenCalled();
    expect(props.onLogout).toHaveBeenCalled();
    expect(getByText(SELLER_DASHBOARD_UI.products.totalProducts)).toBeTruthy();
  });

  it('renders products list branch and delete/edit/add actions', () => {
    const props = createBaseProps();
    const { getByText } = render(
      <SellerDashboardContent {...props} section="products" productView="list" />,
    );

    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.addProduct));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.edit));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.deleteIcon));

    expect(props.onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProductsNew);
    expect(props.onNavigate).toHaveBeenCalledWith(`${ROUTES.dashboardProducts}/p1`);
    expect(props.onDeleteProduct).toHaveBeenCalledWith('p1');
  });

  it('renders products empty list branch', () => {
    const props = createBaseProps();
    const { getByText } = render(
      <SellerDashboardContent {...props} section="products" productView="list" products={[]} />,
    );

    expect(getByText(SELLER_DASHBOARD_UI.products.emptyList)).toBeTruthy();
  });

  it('renders product edit branch and handles form actions', () => {
    const props = createBaseProps();
    const { getByText, getByPlaceholderText } = render(
      <SellerDashboardContent {...props} section="products" productView="edit" />,
    );

    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.productNamePlaceholder), {
      target: { value: 'Changed' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_DASHBOARD_UI.products.basePricePlaceholder), {
      target: { value: '180' },
    });
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.discard));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.products.saveAndPublish));

    expect(props.onSetProductForm).toHaveBeenCalled();
    expect(props.onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProducts);
    expect(props.onSaveProduct).toHaveBeenCalled();
  });

  it('renders orders and customers/settings/reports branches', () => {
    const props = createBaseProps();

    const ordersView = render(<SellerDashboardContent {...props} section="orders" />);
    expect(ordersView.getByText(SELLER_DASHBOARD_UI.products.tableOrderId)).toBeTruthy();

    const customersView = render(
      <SellerDashboardContent
        {...props}
        section="customers"
        customers={[{ id: 'c1' } as never]}
      />,
    );
    fireEvent.change(customersView.getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), {
      target: { value: 'Cust' },
    });
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.cash));
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.borrower));
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));

    expect(props.onSetCustomerName).toHaveBeenCalledWith('Cust');
    expect(props.onSetCustomerType).toHaveBeenCalled();
    expect(props.onSaveCustomer).toHaveBeenCalled();

    const settingsView = render(<SellerDashboardContent {...props} section="settings" />);
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.privateMode));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.publicMode));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.saveSettings));

    expect(props.onSetStorePublic).toHaveBeenCalledWith(false);
    expect(props.onSetStorePublic).toHaveBeenCalledWith(true);
    expect(props.onSaveSettings).toHaveBeenCalled();

    const reportsView = render(<SellerDashboardContent {...props} section="reports" />);
    expect(reportsView.getByText(SELLER_DASHBOARD_UI.reports.notImplemented)).toBeTruthy();
  });

  it('renders alert message and switching-role label', () => {
    const props = createBaseProps();
    const { getByText } = render(
      <SellerDashboardContent
        {...props}
        message={{ type: 'error', text: 'failed' }}
        switchingRole
      />,
    );

    expect(getByText('failed')).toBeTruthy();
    expect(getByText(SELLER_DASHBOARD_UI.nav.switching)).toBeTruthy();
  });
});
