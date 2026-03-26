'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  API_ENDPOINTS,
  CUSTOMER_TYPES,
  ROUTES,
  SELLER_SETTINGS_KEYS,
  UI_STRINGS,
} from '@/lib/constants';
import type { AppUser, Category, Customer, Order, Product } from '@/lib/types';
import { SellerDashboardContent } from './sellerDashboardContent';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
type ProductView = 'list' | 'edit';

type ProductForm = {
  name: string;
  price: string;
  categoryId: string;
};

type MessageState = { type: 'error' | 'success' | ''; text: string };

function getSection(pathname: string): SellerSection {
  if (pathname.startsWith(ROUTES.dashboardProducts)) return 'products';
  if (pathname.startsWith(ROUTES.dashboardOrders)) return 'orders';
  if (pathname.startsWith(ROUTES.dashboardCustomers)) return 'customers';
  if (pathname.startsWith(ROUTES.dashboardReports)) return 'reports';
  if (pathname.startsWith(ROUTES.dashboardSettings)) return 'settings';
  return 'dashboard';
}

function getProductView(pathname: string, section: SellerSection): ProductView {
  if (section !== 'products') return 'list';
  return pathname === ROUTES.dashboardProducts ? 'list' : 'edit';
}

function getRouteProductId(pathname: string, section: SellerSection): string | null {
  if (section !== 'products') return null;
  if (pathname === ROUTES.dashboardProductsNew) return null;
  const match = pathname.match(/^\/dashboard\/products\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function emptyProductForm(): ProductForm {
  return { name: '', price: '', categoryId: '' };
}

function parseProductForm(product: Product): ProductForm {
  return {
    name: product.name,
    price: String(product.price),
    categoryId: product.category?.id || '',
  };
}

export function SellerDashboard(props: {
  user: AppUser;
  categories: Category[];
  onLogout: () => Promise<void>;
}): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();

  const section = useMemo(() => getSection(pathname), [pathname]);
  const productView = useMemo(() => getProductView(pathname, section), [pathname, section]);
  const routeProductId = useMemo(() => getRouteProductId(pathname, section), [pathname, section]);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  const [switchingRole, setSwitchingRole] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [message, setMessage] = useState<MessageState>({ type: '', text: '' });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm());
  const [customerName, setCustomerName] = useState('');
  const [customerType, setCustomerType] = useState<Customer['type']>(CUSTOMER_TYPES.CASH);
  const [storePublic, setStorePublic] = useState(false);

  const fetchProducts = useCallback(async (): Promise<void> => {
    const params = new URLSearchParams();
    params.set('sellerId', props.user.userId);
    const res = await fetch(`${API_ENDPOINTS.resources.products}?${params}`);
    const data = await res.json();
    if (res.ok) setProducts(data.products);
  }, [props.user.userId]);

  const fetchOrders = useCallback(async (): Promise<void> => {
    const res = await fetch(API_ENDPOINTS.resources.orders);
    const data = await res.json();
    if (res.ok) setOrders(data.orders);
  }, []);

  const fetchCustomers = useCallback(async (): Promise<void> => {
    const res = await fetch(API_ENDPOINTS.resources.customers);
    const data = await res.json();
    if (res.ok) setCustomers(data.customers);
  }, []);

  useEffect(() => {
    const load = async (): Promise<void> => {
      setLoading(true);
      await Promise.all([fetchProducts(), fetchOrders(), fetchCustomers()]);
      setLoading(false);
    };
    void load();
  }, [fetchCustomers, fetchOrders, fetchProducts]);

  useEffect(() => {
    const loadSettings = async (): Promise<void> => {
      if (section !== 'settings') return;
      const res = await fetch(API_ENDPOINTS.resources.sellerSettings);
      const data = await res.json();
      if (res.ok) setStorePublic(Boolean(data?.settings?.[SELLER_SETTINGS_KEYS.storePublic]));
    };
    void loadSettings();
  }, [section]);

  useEffect(() => {
    const loadProduct = async (): Promise<void> => {
      if (!routeProductId) return;
      const found = products.find((product) => product.id === routeProductId);
      if (found) {
        setEditingProduct(found);
        setProductForm(parseProductForm(found));
        return;
      }

      const res = await fetch(`${API_ENDPOINTS.resources.products}/${routeProductId}`);
      const data = await res.json();
      if (!res.ok || !data.product) return;
      setEditingProduct(data.product);
      setProductForm(parseProductForm(data.product));
    };

    if (productView === 'edit') void loadProduct();
  }, [productView, products, routeProductId]);

  const showError = useCallback((text: string): void => setMessage({ type: 'error', text }), []);
  const showSuccess = useCallback((text: string): void => setMessage({ type: 'success', text }), []);

  const navigate = useCallback((route: string): void => {
    if (route === ROUTES.dashboardProductsNew) {
      setEditingProduct(null);
      setProductForm(emptyProductForm());
    }
    router.push(route);
  }, [router]);

  const handleSwitchRole = useCallback(async (): Promise<void> => {
    try {
      setSwitchingRole(true);
      const res = await fetch(API_ENDPOINTS.auth.switchRole, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.messages.fallbackSwitchRoleError);
      window.location.href = ROUTES.dashboard;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.messages.fallbackSwitchRoleError;
      showError(msg);
    } finally {
      setSwitchingRole(false);
    }
  }, [showError]);

  const handleProductSave = useCallback(async (): Promise<void> => {
    try {
      setSavingProduct(true);
      const url = editingProduct
        ? `${API_ENDPOINTS.resources.products}/${editingProduct.id}`
        : API_ENDPOINTS.resources.products;
      const method = editingProduct ? 'PUT' : 'POST';
      const payload = {
        name: productForm.name,
        price: productForm.price,
        categoryId: productForm.categoryId || null,
      };
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || SELLER_DASHBOARD_UI.products.fallbackSaveError);
      }

      showSuccess(
        editingProduct
          ? SELLER_DASHBOARD_UI.products.successUpdated
          : SELLER_DASHBOARD_UI.products.successCreated,
      );
      await fetchProducts();
      navigate(ROUTES.dashboardProducts);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.products.fallbackSaveError;
      showError(msg);
    } finally {
      setSavingProduct(false);
    }
  }, [
    editingProduct,
    fetchProducts,
    navigate,
    productForm.categoryId,
    productForm.name,
    productForm.price,
    showError,
    showSuccess,
  ]);

  const handleDeleteProduct = useCallback(async (id: string): Promise<void> => {
    if (!confirm(SELLER_DASHBOARD_UI.products.deleteConfirm)) return;
    const res = await fetch(`${API_ENDPOINTS.resources.products}/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      showError(SELLER_DASHBOARD_UI.products.fallbackDeleteError);
      return;
    }
    await fetchProducts();
    showSuccess(SELLER_DASHBOARD_UI.products.successDeleted);
  }, [fetchProducts, showError, showSuccess]);

  const handleSaveCustomer = useCallback(async (): Promise<void> => {
    if (!customerName.trim()) {
      showError(SELLER_DASHBOARD_UI.customers.customerNameRequired);
      return;
    }

    try {
      setSavingCustomer(true);
      const res = await fetch(API_ENDPOINTS.resources.customers, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: customerName.trim(), type: customerType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.customers.fallbackSaveError);
      setCustomerName('');
      setCustomerType(CUSTOMER_TYPES.CASH);
      await fetchCustomers();
      showSuccess(SELLER_DASHBOARD_UI.customers.successAdded);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.customers.fallbackSaveError;
      showError(msg);
    } finally {
      setSavingCustomer(false);
    }
  }, [customerName, customerType, fetchCustomers, showError, showSuccess]);

  const handleSaveSettings = useCallback(async (): Promise<void> => {
    try {
      setSavingSettings(true);
      const res = await fetch(API_ENDPOINTS.resources.sellerSettings, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [SELLER_SETTINGS_KEYS.storePublic]: storePublic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.settings.fallbackSaveError);
      showSuccess(SELLER_DASHBOARD_UI.settings.successSaved);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.settings.fallbackSaveError;
      showError(msg);
    } finally {
      setSavingSettings(false);
    }
  }, [showError, showSuccess, storePublic]);

  if (loading) {
    return <div className="loading" style={{ minHeight: '100vh' }}><div className="spinner"></div></div>;
  }

  return (
    <div className="container fade-in">
      <SellerDashboardContent
        section={section}
        productView={productView}
        products={products}
        orders={orders}
        customers={customers}
        categories={props.categories}
        message={message}
        switchingRole={switchingRole}
        savingProduct={savingProduct}
        savingCustomer={savingCustomer}
        savingSettings={savingSettings}
        storePublic={storePublic}
        productForm={productForm}
        onSetProductForm={setProductForm}
        customerName={customerName}
        onSetCustomerName={setCustomerName}
        onSetCustomerType={setCustomerType}
        onSetStorePublic={setStorePublic}
        onNavigate={navigate}
        onSwitchRole={() => void handleSwitchRole()}
        onLogout={() => void props.onLogout().then(() => router.push(ROUTES.login))}
        onSaveProduct={() => void handleProductSave()}
        onDeleteProduct={(id) => void handleDeleteProduct(id)}
        onSaveCustomer={() => void handleSaveCustomer()}
        onSaveSettings={() => void handleSaveSettings()}
      />
    </div>
  );
}
