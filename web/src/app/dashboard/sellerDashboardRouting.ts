import { ROUTES } from '@/lib/constants';

export type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
export type ProductView = 'list' | 'edit';

export function getSection(pathname: string): SellerSection {
  if (pathname.startsWith(ROUTES.dashboardProducts)) return 'products';
  if (pathname.startsWith(ROUTES.dashboardOrders)) return 'orders';
  if (pathname.startsWith(ROUTES.dashboardCustomers)) return 'customers';
  if (pathname.startsWith(ROUTES.dashboardReports)) return 'reports';
  if (pathname.startsWith(ROUTES.dashboardSettings)) return 'settings';
  return 'dashboard';
}

export function getProductView(pathname: string, section: SellerSection): ProductView {
  if (section !== 'products') return 'list';
  return pathname === ROUTES.dashboardProducts ? 'list' : 'edit';
}

export function getRouteProductId(pathname: string, section: SellerSection): string | null {
  if (section !== 'products') return null;
  if (pathname === ROUTES.dashboardProductsNew) return null;
  const match = pathname.match(/^\/dashboard\/products\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}
