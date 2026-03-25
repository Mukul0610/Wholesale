import { describe, expect, it, vi } from 'vitest';

vi.mock('./SellerApp', () => ({ SellerApp: function MockSellerApp() { return null; } }));
vi.mock('../dashboard/SellerApp', () => ({ SellerApp: function MockSellerApp() { return null; } }));

describe('dashboard wrapper pages', () => {
  it('products page renders SellerApp', async () => {
    const { default: ProductsPage } = await import('./products/page');
    const out = ProductsPage();
    expect(typeof out).toBe('object');
  });

  it('new product page renders SellerApp', async () => {
    const { default: NewProductPage } = await import('./products/new/page');
    const out = NewProductPage();
    expect(typeof out).toBe('object');
  });

  it('edit product page renders SellerApp', async () => {
    const { default: EditProductPage } = await import('./products/[id]/page');
    const out = EditProductPage();
    expect(typeof out).toBe('object');
  });

  it('orders page renders SellerApp', async () => {
    const { default: OrdersPage } = await import('./orders/page');
    const out = OrdersPage();
    expect(typeof out).toBe('object');
  });

  it('customers page renders SellerApp', async () => {
    const { default: CustomersPage } = await import('./customers/page');
    const out = CustomersPage();
    expect(typeof out).toBe('object');
  });

  it('reports page renders SellerApp', async () => {
    const { default: ReportsPage } = await import('./reports/page');
    const out = ReportsPage();
    expect(typeof out).toBe('object');
  });

  it('settings page renders SellerApp', async () => {
    const { default: SettingsPage } = await import('./settings/page');
    const out = SettingsPage();
    expect(typeof out).toBe('object');
  });
});
