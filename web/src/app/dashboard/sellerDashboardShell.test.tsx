import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ROUTES, UI_STRINGS } from '@/lib/constants';
import { SellerDashboardShell, SellerOverviewSection } from './sellerDashboardShell';

describe('sellerDashboardShell', () => {
  it('renders shell actions and navigates from sidebar/topbar', async () => {
    const onNavigate = vi.fn();
    const onSwitchRole = vi.fn();
    const onLogout = vi.fn();

    const { getByText } = render(
      <SellerDashboardShell
        section="orders"
        switchingRole={false}
        title="Orders"
        onNavigate={onNavigate}
        onSwitchRole={onSwitchRole}
        onLogout={onLogout}
      >
        <div>content</div>
      </SellerDashboardShell>,
    );

    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.nav.products));
    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.products.addProduct));
    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.nav.switchToBuyer));
    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.nav.logout));

    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProducts);
    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProductsNew);
    expect(onSwitchRole).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });

  it('hides add-product button on products section and omits header on dashboard', () => {
    const onNavigate = vi.fn();

    const { queryByRole, queryByText, rerender } = render(
      <SellerDashboardShell
        section="products"
        switchingRole={false}
        title="Products"
        onNavigate={onNavigate}
        onSwitchRole={vi.fn()}
        onLogout={vi.fn()}
      >
        <div>content</div>
      </SellerDashboardShell>,
    );

    expect(queryByText(UI_STRINGS.dashboardSeller.products.addProduct)).toBeNull();

    rerender(
      <SellerDashboardShell
        section="dashboard"
        switchingRole={false}
        title="Dashboard"
        onNavigate={onNavigate}
        onSwitchRole={vi.fn()}
        onLogout={vi.fn()}
      >
        <div>content</div>
      </SellerDashboardShell>,
    );

    expect(queryByRole('heading', { name: 'Dashboard' })).toBeNull();
  });

  it('renders overview actions', () => {
    const onNavigate = vi.fn();

    const { getByRole, getByText } = render(
      <SellerOverviewSection
        productsCount={3}
        ordersCount={4}
        revenueText="1000"
        onNavigate={onNavigate}
      />,
    );

    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.products.addProduct));
    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.customers.newClientProfileTitle));
    fireEvent.click(getByText(UI_STRINGS.dashboardSeller.settings.storeSettings));
    fireEvent.click(getByRole('button', { name: UI_STRINGS.dashboardSeller.nav.reports }));

    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardProducts);
    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardCustomers);
    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardSettings);
    expect(onNavigate).toHaveBeenCalledWith(ROUTES.dashboardReports);
  });
});
