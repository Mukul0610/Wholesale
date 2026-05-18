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
    savingCustomer: false,
    editingCustomerId: null,
    savingSettings: false,
    storePublic: false,
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    customerPhotoUrl: '',
    customerType: 'CASH' as const,
    uploadingCustomerPhoto: false,
    onSetCustomerName: vi.fn(),
    onSetCustomerPhone: vi.fn(),
    onSetCustomerAddress: vi.fn(),
    onSetCustomerType: vi.fn(),
    onEditCustomer: vi.fn(),
    onCancelCustomerEdit: vi.fn(),
    onCustomerPhotoSelected: vi.fn(),
    onSetStorePublic: vi.fn(),
    storeProfileForm: {
      storeName: 'new-rai',
      displayName: 'New Rai',
      description: 'desc',
      logoUrl: '',
    },
    accessLinks: [{ token: 'token1234', createdAt: 'x', revokedAt: null }],
    savingStoreProfile: false,
    creatingAccessLink: false,
    uploadingShopPicture: false,
    onSetStoreProfileForm: vi.fn(),
    onShopPictureSelected: vi.fn(),
    onSaveStoreProfile: vi.fn(),
    onCreateAccessLink: vi.fn(),
    onRevokeAccessLink: vi.fn(),
    onNavigate: vi.fn(),
    onSwitchRole: vi.fn(),
    onLogout: vi.fn(),
    onDeleteProduct: vi.fn(),
    onSaveCustomer: vi.fn(),
    onSaveSettings: vi.fn(),
  };
}

describe('SellerDashboardContent', () => {
  it('renders dashboard section and navbar actions', () => {
    const props = createBaseProps();
    const { getAllByText, getByText } = render(<SellerDashboardContent {...props} />);

    fireEvent.click(getAllByText(SELLER_DASHBOARD_UI.nav.dashboard)[0]);
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.products));
    fireEvent.click(getByText(SELLER_DASHBOARD_UI.nav.orders));
    fireEvent.click(getAllByText(SELLER_DASHBOARD_UI.nav.customers)[0]);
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

  it('uses images array fallback in seller product list preview', () => {
    const props = createBaseProps();
    const { getByAltText } = render(
      <SellerDashboardContent
        {...props}
        section="products"
        productView="list"
        products={[
          {
            id: 'p2',
            name: 'Gallery Product',
            description: 'd',
            price: 10,
            minOrder: 1,
            unit: 'piece',
            stock: 3,
            image: '',
            images: ['/gallery.png'],
            category: { id: 'c1', name: 'Cat', icon: 'x' },
            seller: { id: 's1', name: 'Seller' },
          },
        ]}
      />,
    );

    expect(getByAltText('Gallery Product')).toBeTruthy();
  });

  it('renders products empty list branch', () => {
    const props = createBaseProps();
    const { getByText } = render(
      <SellerDashboardContent {...props} section="products" productView="list" products={[]} />,
    );

    expect(getByText(SELLER_DASHBOARD_UI.products.emptyList)).toBeTruthy();
  });

  it('renders orders and customers/settings/reports branches', () => {
    const props = createBaseProps();

    const ordersView = render(<SellerDashboardContent {...props} section="orders" />);
    expect(ordersView.getByText(SELLER_DASHBOARD_UI.products.tableOrderId)).toBeTruthy();

    const customersView = render(
      <SellerDashboardContent
        {...props}
        section="customers"
        customers={[
          {
            id: 'c1',
            name: 'Cust One',
            type: 'CASH' as const,
            createdAt: '2026-01-01T00:00:00.000Z',
            phone: '+91 9000000000',
            address: 'Area 51',
          },
        ]}
      />,
    );
    fireEvent.change(customersView.getByPlaceholderText(SELLER_DASHBOARD_UI.customers.namePlaceholder), {
      target: { value: 'Cust' },
    });
    fireEvent.change(customersView.getByPlaceholderText(SELLER_DASHBOARD_UI.customers.phonePlaceholder), {
      target: { value: '+91 9000000000' },
    });
    fireEvent.change(customersView.getByPlaceholderText(SELLER_DASHBOARD_UI.customers.addressPlaceholder), {
      target: { value: 'Area 51' },
    });

    const photo = new File(['x'], 'customer.png', { type: 'image/png' });
    fireEvent.change(customersView.getByTestId('customer-photo-input'), {
      target: { files: [photo] },
    });

    fireEvent.click(customersView.getAllByText(SELLER_DASHBOARD_UI.customers.cash)[0]);
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.borrower));
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.saveCustomer));

    expect(props.onSetCustomerName).toHaveBeenCalledWith('Cust');
    expect(props.onSetCustomerPhone).toHaveBeenCalledWith('+91 9000000000');
    expect(props.onSetCustomerAddress).toHaveBeenCalledWith('Area 51');
    expect(props.onSetCustomerType).toHaveBeenCalled();
    expect(props.onCustomerPhotoSelected).toHaveBeenCalled();
    expect(props.onSaveCustomer).toHaveBeenCalled();
    expect(customersView.getByText(SELLER_DASHBOARD_UI.customers.listTitle)).toBeTruthy();
    expect(customersView.getByText('Cust One')).toBeTruthy();
    fireEvent.click(customersView.getByText(SELLER_DASHBOARD_UI.customers.editCustomer));
    expect(props.onEditCustomer).toHaveBeenCalled();

    const settingsView = render(<SellerDashboardContent {...props} section="settings" />);
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.privateMode));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.publicMode));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.saveSettings));
    fireEvent.change(settingsView.getByPlaceholderText(SELLER_DASHBOARD_UI.settings.storeNamePlaceholder), {
      target: { value: 'new-rai-2' },
    });
    fireEvent.change(settingsView.getByPlaceholderText(SELLER_DASHBOARD_UI.settings.displayNamePlaceholder), {
      target: { value: 'New Rai 2' },
    });
    fireEvent.change(settingsView.getByPlaceholderText(SELLER_DASHBOARD_UI.settings.descriptionPlaceholder), {
      target: { value: 'desc' },
    });
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.saveProfile));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.createAccessLink));
    fireEvent.click(settingsView.getByText(SELLER_DASHBOARD_UI.settings.revokeAccessLink));

    expect(props.onSetStorePublic).toHaveBeenCalledWith(false);
    expect(props.onSetStorePublic).toHaveBeenCalledWith(true);
    expect(props.onSaveSettings).toHaveBeenCalled();
    expect(props.onSetStoreProfileForm).toHaveBeenCalled();
    expect(props.onSaveStoreProfile).toHaveBeenCalled();
    expect(props.onCreateAccessLink).toHaveBeenCalled();
    expect(props.onRevokeAccessLink).toHaveBeenCalledWith('token1234');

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
