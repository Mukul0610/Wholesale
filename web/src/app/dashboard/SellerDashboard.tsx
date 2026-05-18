'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  API_ENDPOINTS,
  ROUTES,
  SELLER_SETTINGS_KEYS,
  UI_STRINGS,
} from '@/lib/constants';
import type { AppUser, Category, Customer, Order, Product } from '@/lib/types';
import { SellerDashboardContent } from './sellerDashboardContent';
import { SellerProductEditorSection } from './SellerProductEditorSection';
import {
  buildProductSavePayload,
  emptyProductForm,
  parseProductForm,
} from './sellerProductForm';
import type { ProductForm } from './sellerProductForm';
import {
  getProductView,
  getRouteProductId,
  getSection,
} from './sellerDashboardRouting';
import { useSellerCustomerOnboarding } from './useSellerCustomerOnboarding';
import { useSellerStoreProfile } from './useSellerStoreProfile';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type MessageState = { type: 'error' | 'success' | ''; text: string };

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
  const [savingSettings, setSavingSettings] = useState(false);

  const [message, setMessage] = useState<MessageState>({ type: '', text: '' });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm());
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

  const customerOnboarding = useSellerCustomerOnboarding({
    fetchCustomers,
    showError,
    showSuccess,
  });

  const storeProfile = useSellerStoreProfile({
    enabled: section === 'settings',
    showError,
    showSuccess,
  });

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
        ...buildProductSavePayload(productForm),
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
    productForm,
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

  if (section === 'products' && productView === 'edit') {
    return (
      <div className="container fade-in">
        {message.text && (
          <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {message.text}
          </div>
        )}

        <SellerProductEditorSection
          mode={editingProduct ? 'edit' : 'new'}
          categories={props.categories}
          saving={savingProduct}
          productForm={productForm}
          onSetProductForm={setProductForm}
          onDiscard={() => navigate(ROUTES.dashboardProducts)}
          onSave={() => void handleProductSave()}
          onError={showError}
        />
      </div>
    );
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
        savingCustomer={customerOnboarding.savingCustomer}
        editingCustomerId={customerOnboarding.editingCustomerId}
        savingSettings={savingSettings}
        storePublic={storePublic}
        customerName={customerOnboarding.customerName}
        onSetCustomerName={customerOnboarding.setCustomerName}
        customerPhone={customerOnboarding.customerPhone}
        customerAddress={customerOnboarding.customerAddress}
        customerPhotoUrl={customerOnboarding.customerPhotoUrl}
        customerType={customerOnboarding.customerType}
        uploadingCustomerPhoto={customerOnboarding.uploadingCustomerPhoto}
        onSetCustomerPhone={customerOnboarding.setCustomerPhone}
        onSetCustomerAddress={customerOnboarding.setCustomerAddress}
        onSetCustomerType={customerOnboarding.setCustomerType}
        onEditCustomer={customerOnboarding.startEditingCustomer}
        onCancelCustomerEdit={customerOnboarding.cancelEditingCustomer}
        onCustomerPhotoSelected={(files) => void customerOnboarding.handleCustomerPhotoSelected(files)}
        onSetStorePublic={setStorePublic}
        storeProfileForm={storeProfile.storeProfileForm}
        accessLinks={storeProfile.accessLinks}
        savingStoreProfile={storeProfile.savingStoreProfile}
        creatingAccessLink={storeProfile.creatingAccessLink}
        uploadingShopPicture={storeProfile.uploadingShopPicture}
        onSetStoreProfileForm={(updater) => {
          storeProfile.setStoreProfileForm((prev) => updater(prev));
        }}
        onShopPictureSelected={(files) => void storeProfile.handleShopPictureSelected(files)}
        onSaveStoreProfile={() => void storeProfile.saveStoreProfile()}
        onCreateAccessLink={() => void storeProfile.createAccessLink()}
        onRevokeAccessLink={(token) => void storeProfile.revokeAccessLink(token)}
        onNavigate={navigate}
        onSwitchRole={() => void handleSwitchRole()}
        onLogout={() => void props.onLogout().then(() => router.push(ROUTES.login))}
        onDeleteProduct={(id) => void handleDeleteProduct(id)}
        onSaveCustomer={() => void customerOnboarding.handleSaveCustomer()}
        onSaveSettings={() => void handleSaveSettings()}
      />
    </div>
  );
}
