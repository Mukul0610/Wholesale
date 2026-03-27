import { describe, it, expect } from 'vitest';
import { ROUTES } from '@/lib/constants';
import { getProductView, getRouteProductId, getSection } from './sellerDashboardRouting';

describe('sellerDashboardRouting', () => {
  it('getSection maps dashboard routes', () => {
    expect(getSection(ROUTES.dashboard)).toBe('dashboard');
    expect(getSection(ROUTES.dashboardProducts)).toBe('products');
    expect(getSection(ROUTES.dashboardOrders)).toBe('orders');
    expect(getSection(ROUTES.dashboardCustomers)).toBe('customers');
    expect(getSection(ROUTES.dashboardReports)).toBe('reports');
    expect(getSection(ROUTES.dashboardSettings)).toBe('settings');
  });

  it('getProductView and getRouteProductId map product routes', () => {
    expect(getProductView(ROUTES.dashboardOrders, 'orders')).toBe('list');
    expect(getProductView(ROUTES.dashboardProducts, 'products')).toBe('list');
    expect(getProductView(`${ROUTES.dashboardProducts}/p1`, 'products')).toBe('edit');

    expect(getRouteProductId(ROUTES.dashboard, 'dashboard')).toBe(null);
    expect(getRouteProductId(ROUTES.dashboardProductsNew, 'products')).toBe(null);
    expect(getRouteProductId(`${ROUTES.dashboardProducts}/p1`, 'products')).toBe('p1');
  });
});
