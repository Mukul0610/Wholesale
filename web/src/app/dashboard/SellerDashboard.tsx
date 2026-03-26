'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { API_ENDPOINTS, CUSTOMER_TYPES, ROUTES, SELLER_SETTINGS_KEYS, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { AppUser, Category, Customer, Product, Order } from '@/lib/types';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
type ProductView = 'list' | 'edit';

type VariantDraft = {
    key: string;
    name: string;
    stock: string;
    imageUrl: string;
    imageFile: File | null;
    imagePreview: string;
    sizes: string[];
};

type ImageDraft = {
    key: string;
    url: string;
    file: File | null;
    preview: string;
};

export function SellerDashboard(props: {
    user: AppUser;
    categories: Category[];
    onLogout: () => Promise<void>;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const activeSection: SellerSection = useMemo(() => {
        if (pathname.startsWith(ROUTES.dashboardProducts)) return 'products';
        if (pathname.startsWith(ROUTES.dashboardOrders)) return 'orders';
        if (pathname.startsWith(ROUTES.dashboardCustomers)) return 'customers';
        if (pathname.startsWith(ROUTES.dashboardReports)) return 'reports';
        if (pathname.startsWith(ROUTES.dashboardSettings)) return 'settings';
        return 'dashboard';
    }, [pathname]);

    const productView: ProductView = useMemo(() => {
        if (activeSection !== 'products') return 'list';
        if (pathname === ROUTES.dashboardProducts) return 'list';
        return 'edit';
    }, [activeSection, pathname]);

    const productRouteId = useMemo(() => {
        if (activeSection !== 'products') return null;
        if (pathname === ROUTES.dashboardProductsNew) return null;
        const m = pathname.match(/^\/dashboard\/products\/([^/]+)$/);
        return m ? decodeURIComponent(m[1]) : null;
    }, [activeSection, pathname]);

    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [switchingRole, setSwitchingRole] = useState(false);
    const [loadedProductId, setLoadedProductId] = useState<string | null>(null);

    const [message, setMessage] = useState({ type: '', text: '' });
    const messageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [productForm, setProductForm] = useState({
        name: '',
        sku: '',
        description: '',
        categoryId: '',
        price: '',
        profitCash: '',
        profitBorrow: '',
        minOrder: '1',
        unit: 'pairs',
        stock: '0',
        image: '',
        material: '',
        soleType: '',
        weight: '',
        origin: '',
    });
    const [images, setImages] = useState<ImageDraft[]>([]);
    const [uploading, setUploading] = useState(false);

    const [variants, setVariants] = useState<VariantDraft[]>([]);

    const [customerForm, setCustomerForm] = useState({
        name: '',
        phone: '',
        address: '',
        type: CUSTOMER_TYPES.CASH as Customer['type'],
    });
    const [customerPhoto, setCustomerPhoto] = useState<{ file: File | null; preview: string }>(() => ({ file: null, preview: '' }));
    const [savingCustomer, setSavingCustomer] = useState(false);

    const [storePublic, setStorePublic] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);

    const makeKey = useCallback(() => `${Date.now()}-${Math.random().toString(16).slice(2)}`, []);

    const scheduleMessageClear = useCallback((delayMs: number) => {
        if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
        messageTimeoutRef.current = setTimeout(() => {
            setMessage({ type: '', text: '' });
            messageTimeoutRef.current = null;
        }, delayMs);
    }, []);

    useEffect(() => {
        return () => {
            if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
        };
    }, []);

    const fetchProducts = useCallback(async () => {
        const params = new URLSearchParams();
        params.set('sellerId', props.user.userId);
        const res = await fetch(`${API_ENDPOINTS.resources.products}?${params}`);
        const data = await res.json();
        if (res.ok) setProducts(data.products);
    }, [props.user.userId]);

    const fetchOrders = useCallback(async () => {
        const res = await fetch(API_ENDPOINTS.resources.orders);
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    const fetchCustomers = useCallback(async () => {
        const res = await fetch(API_ENDPOINTS.resources.customers);
        const data = await res.json();
        if (res.ok) setCustomers(data.customers);
    }, []);

    useEffect(() => {
        async function init() {
            setLoading(true);
            await Promise.all([fetchProducts(), fetchOrders(), fetchCustomers()]);
            setLoading(false);
        }
        init();
    }, [fetchProducts, fetchOrders, fetchCustomers]);

    useEffect(() => {
        async function loadSettings() {
            if (activeSection !== 'settings') return;
            const res = await fetch(API_ENDPOINTS.resources.sellerSettings);
            const data = await res.json();
            if (res.ok) setStorePublic(Boolean(data?.settings?.[SELLER_SETTINGS_KEYS.storePublic]));
        }
        loadSettings();
    }, [activeSection]);

    const clearProductForm = useCallback(() => {
        setEditProduct(null);
        setProductForm({
            name: '',
            sku: '',
            description: '',
            categoryId: '',
            price: '',
            profitCash: '',
            profitBorrow: '',
            minOrder: '1',
            unit: 'pairs',
            stock: '0',
            image: '',
            material: '',
            soleType: '',
            weight: '',
            origin: '',
        });
        setImages([]);
        setVariants([]);
    }, []);

    const clearCustomerForm = useCallback(() => {
        setCustomerForm({ name: '', phone: '', address: '', type: CUSTOMER_TYPES.CASH });
        setCustomerPhoto({ file: null, preview: '' });
    }, []);

    const openCreateProduct = useCallback(() => {
        clearProductForm();
        router.push(ROUTES.dashboardProductsNew);
    }, [clearProductForm, router]);

    const setProductFromRecord = useCallback((product: Product) => {
        setEditProduct(product);
        setLoadedProductId(product.id);

        const productImages = Array.isArray(product.images) ? product.images : [];
        const derivedImages = (productImages.length ? productImages : (product.image ? [product.image] : []))
            .slice(0, 5)
            .map((url) => ({
                key: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                url,
                file: null,
                preview: url,
            }));

        setProductForm({
            name: product.name,
            sku: product.sku ? String(product.sku) : '',
            description: product.description,
            categoryId: product.category.id,
            price: String(product.price),
            profitCash: product.profitCash != null ? String(product.profitCash) : '',
            profitBorrow: product.profitBorrow != null ? String(product.profitBorrow) : '',
            minOrder: String(product.minOrder),
            unit: product.unit,
            stock: String(product.stock),
            image: product.image || '',
            material: product.material || '',
            soleType: product.soleType || '',
            weight: product.weight || '',
            origin: product.origin || '',
        });

        setImages(derivedImages);

        const variantDrafts: VariantDraft[] = (product.variants || []).map((v) => ({
            key: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            name: v.name,
            stock: String(v.stock ?? 0),
            imageUrl: v.image || '',
            imageFile: null,
            imagePreview: v.image || '',
            sizes: Array.isArray(v.sizes) ? v.sizes : [],
        }));
        setVariants(variantDrafts);
    }, []);

    const openEditProduct = useCallback((product: Product) => {
        setProductFromRecord(product);
        router.push(`${ROUTES.dashboardProducts}/${product.id}`);
    }, [router, setProductFromRecord]);

    const handleSwitchRole = useCallback(async () => {
        try {
            setSwitchingRole(true);
            const res = await fetch(API_ENDPOINTS.auth.switchRole, { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.messages.fallbackSwitchRoleError);
            window.location.href = ROUTES.dashboard;
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.messages.fallbackSwitchRoleError;
            setMessage({ type: 'error', text: msg });
        } finally {
            setSwitchingRole(false);
        }
    }, []);

    useEffect(() => {
        if (pathname === ROUTES.dashboardProductsNew) {
            setLoadedProductId(null);
            clearProductForm();
        }
    }, [pathname, clearProductForm]);

    useEffect(() => {
        async function load() {
            if (!productRouteId) return;
            if (loadedProductId === productRouteId) return;

            const inList = products.find((p) => p.id === productRouteId);
            if (inList) {
                setProductFromRecord(inList);
                return;
            }

            const res = await fetch(`${API_ENDPOINTS.resources.products}/${productRouteId}`);
            const data = await res.json();
            if (res.ok && data.product) {
                setProductFromRecord(data.product);
            }
        }

        load();
    }, [loadedProductId, productRouteId, products, setProductFromRecord]);

    const handleProductSubmit = useCallback(async () => {
        try {
            setUploading(false);

            setUploading(true);

            const uploadedImages: ImageDraft[] = [];
            for (const img of images) {
                if (img.file) {
                    const fd = new FormData();
                    fd.append('file', img.file);
                    const upRes = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: fd });
                    const upData = await upRes.json();
                    if (!upRes.ok) throw new Error(upData.error || SELLER_DASHBOARD_UI.products.uploadError);
                    uploadedImages.push({ ...img, url: upData.url, file: null, preview: upData.url });
                } else if (img.url) {
                    uploadedImages.push(img);
                }
            }

            const uploadedVariants: VariantDraft[] = [];
            for (const v of variants) {
                if (v.imageFile) {
                    const fd = new FormData();
                    fd.append('file', v.imageFile);
                    const upRes = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: fd });
                    const upData = await upRes.json();
                    if (!upRes.ok) throw new Error(upData.error || SELLER_DASHBOARD_UI.products.uploadError);
                    uploadedVariants.push({ ...v, imageUrl: upData.url, imageFile: null, imagePreview: upData.url });
                } else {
                    uploadedVariants.push(v);
                }
            }

            const imageUrls = uploadedImages.map((i) => i.url).filter(Boolean).slice(0, 5);
            const primaryImage = imageUrls[0] || '';

            const payloadVariants = uploadedVariants
                .map((v) => ({
                    name: v.name.trim(),
                    stock: v.stock,
                    image: v.imageUrl || null,
                    sizes: v.sizes,
                }))
                .filter((v) => v.name.length > 0);

            const url = editProduct ? `${API_ENDPOINTS.resources.products}/${editProduct.id}` : API_ENDPOINTS.resources.products;
            const method = editProduct ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: productForm.name,
                    sku: productForm.sku,
                    description: productForm.description,
                    price: productForm.price,
                    profitCash: productForm.profitCash,
                    profitBorrow: productForm.profitBorrow,
                    minOrder: productForm.minOrder,
                    unit: productForm.unit,
                    stock: productForm.stock,
                    categoryId: productForm.categoryId,
                    image: primaryImage,
                    images: imageUrls,
                    material: productForm.material,
                    soleType: productForm.soleType,
                    weight: productForm.weight,
                    origin: productForm.origin,
                    variants: payloadVariants,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.products.fallbackSaveError);

            setMessage({ type: 'success', text: editProduct ? SELLER_DASHBOARD_UI.products.successUpdated : SELLER_DASHBOARD_UI.products.successCreated });
            scheduleMessageClear(2500);

            await fetchProducts();
            router.push(ROUTES.dashboardProducts);
            clearProductForm();
            setImages(uploadedImages);
            setVariants(uploadedVariants);
            setUploading(false);
        } catch (err: unknown) {
            setUploading(false);
            const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.products.fallbackSaveError;
            setMessage({ type: 'error', text: msg });
        }
    }, [clearProductForm, editProduct, fetchProducts, images, productForm, router, scheduleMessageClear, variants]);

    const handleCustomerSubmit = useCallback(async () => {
        try {
            if (!customerForm.name.trim()) {
                setMessage({ type: 'error', text: SELLER_DASHBOARD_UI.customers.customerNameRequired });
                return;
            }

            setSavingCustomer(true);

            let photoUrl = '';
            if (customerPhoto.file) {
                const fd = new FormData();
                fd.append('file', customerPhoto.file);
                const upRes = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: fd });
                const upData = await upRes.json();
                if (!upRes.ok) throw new Error(upData.error || SELLER_DASHBOARD_UI.customers.photoUploadError);
                photoUrl = upData.url;
            }

            const res = await fetch(API_ENDPOINTS.resources.customers, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: customerForm.name,
                    phone: customerForm.phone,
                    address: customerForm.address,
                    type: customerForm.type,
                    photoUrl,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.customers.fallbackSaveError);

            setMessage({ type: 'success', text: SELLER_DASHBOARD_UI.customers.successAdded });
            scheduleMessageClear(2500);
            clearCustomerForm();
            await fetchCustomers();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.customers.fallbackSaveError;
            setMessage({ type: 'error', text: msg });
        } finally {
            setSavingCustomer(false);
        }
    }, [clearCustomerForm, customerForm, customerPhoto.file, fetchCustomers, scheduleMessageClear]);

    const deleteProduct = useCallback(
        async (id: string) => {
            if (!confirm(SELLER_DASHBOARD_UI.products.deleteConfirm)) return;
            try {
                const res = await fetch(`${API_ENDPOINTS.resources.products}/${id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error(SELLER_DASHBOARD_UI.products.fallbackDeleteActionError);
                await fetchProducts();
                setMessage({ type: 'success', text: SELLER_DASHBOARD_UI.products.successDeleted });
                scheduleMessageClear(2000);
            } catch {
                setMessage({ type: 'error', text: SELLER_DASHBOARD_UI.products.fallbackDeleteError });
            }
        },
        [fetchProducts, scheduleMessageClear]
    );

    const headerTitle = useMemo(() => {
        if (activeSection === 'dashboard') return SELLER_DASHBOARD_UI.header.dashboard;
        if (activeSection === 'products' && productView === 'edit') {
            return editProduct ? SELLER_DASHBOARD_UI.header.editProduct : SELLER_DASHBOARD_UI.header.addNewProduct;
        }
        if (activeSection === 'products') return SELLER_DASHBOARD_UI.header.products;
        if (activeSection === 'orders') return SELLER_DASHBOARD_UI.header.orders;
        if (activeSection === 'customers') return SELLER_DASHBOARD_UI.header.customers;
        if (activeSection === 'reports') return SELLER_DASHBOARD_UI.header.reports;
        return SELLER_DASHBOARD_UI.header.settings;
    }, [activeSection, editProduct, productView]);

    const showBack = activeSection === 'products' && productView === 'edit';

    if (loading) {
        return (
            <div className="loading" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    /* c8 ignore start */
    return (
        <div className="admin-layout">
            <aside className="admin-sidebar">
                <div className="admin-brand">
                    <div className="admin-brand-dot">●</div>
                    <div>
                        <div className="admin-brand-title">{SELLER_DASHBOARD_UI.nav.brandTitle}</div>
                        <div className="admin-brand-sub">{SELLER_DASHBOARD_UI.nav.brandSubtitle}</div>
                    </div>
                </div>

                <nav className="admin-nav">
                    <button className={`admin-nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
                        onClick={() => router.push(ROUTES.dashboard)}>
                        <span className="admin-nav-icon">▦</span>
                        {SELLER_DASHBOARD_UI.nav.dashboard}
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'products' ? 'active' : ''}`}
                        onClick={() => router.push(ROUTES.dashboardProducts)}>
                        <span className="admin-nav-icon">🧊</span>
                        {SELLER_DASHBOARD_UI.nav.products}
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'orders' ? 'active' : ''}`}
                        onClick={() => router.push(ROUTES.dashboardOrders)}>
                        <span className="admin-nav-icon">🧾</span>
                        {SELLER_DASHBOARD_UI.nav.orders}
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'customers' ? 'active' : ''}`}
                        onClick={() => router.push(ROUTES.dashboardCustomers)}>
                        <span className="admin-nav-icon">👥</span>
                        {SELLER_DASHBOARD_UI.nav.customers}
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'reports' ? 'active' : ''}`}
                        onClick={() => router.push(ROUTES.dashboardReports)}>
                        <span className="admin-nav-icon">📊</span>
                        {SELLER_DASHBOARD_UI.nav.reports}
                    </button>
                </nav>

                <div className="admin-sidebar-footer">
                    <button className={`admin-nav-item ${activeSection === 'settings' ? 'active' : ''}`} onClick={() => router.push(ROUTES.dashboardSettings)}>
                        <span className="admin-nav-icon">⚙️</span>
                        {SELLER_DASHBOARD_UI.nav.settings}
                    </button>
                    <button className="admin-nav-item" onClick={handleSwitchRole} disabled={switchingRole}>
                        <span className="admin-nav-icon">🔁</span>
                        {switchingRole ? SELLER_DASHBOARD_UI.nav.switching : SELLER_DASHBOARD_UI.nav.switchToBuyer}
                    </button>
                    <button className="admin-logout" onClick={async () => {
                        await props.onLogout();
                        router.push(ROUTES.login);
                    }}>
                        {SELLER_DASHBOARD_UI.nav.logout}
                    </button>
                </div>
            </aside>

            <main className="admin-main">
                <header className="admin-topbar">
                    <div className="admin-topbar-left">
                        {showBack && (
                            <button className="icon-btn" onClick={() => router.push(ROUTES.dashboardProducts)} aria-label={SELLER_DASHBOARD_UI.nav.backButtonAriaLabel}>
                                ←
                            </button>
                        )}
                        <div className="admin-topbar-title">{headerTitle}</div>
                    </div>

                    <div className="admin-topbar-actions">
                        {activeSection === 'products' && productView === 'edit' ? (
                            <>
                                <button className="btn btn-secondary" onClick={() => { clearProductForm(); router.push(ROUTES.dashboardProducts); }}>
                                    {SELLER_DASHBOARD_UI.products.discard}
                                </button>
                                <button className="btn btn-primary" onClick={handleProductSubmit} disabled={uploading}>
                                    {uploading ? SELLER_DASHBOARD_UI.products.uploading : SELLER_DASHBOARD_UI.products.saveAndPublish}
                                </button>
                            </>
                        ) : activeSection === 'products' ? (
                            <button className="btn btn-primary" onClick={openCreateProduct}>
                                {SELLER_DASHBOARD_UI.products.addProduct}
                            </button>
                        ) : null}
                    </div>
                </header>

                <div className="admin-content">
                    {message.text && (
                        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                            {message.text}
                        </div>
                    )}

                    {activeSection === 'dashboard' && (
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon">📦</div>
                                <div className="stat-value">{products.length}</div>
                                <div className="stat-label">{SELLER_DASHBOARD_UI.products.totalProducts}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">📋</div>
                                <div className="stat-value">{orders.length}</div>
                                <div className="stat-label">{SELLER_DASHBOARD_UI.products.totalOrders}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">💰</div>
                                <div className="stat-value">₹{orders.reduce((sum, o) => sum + o.total, 0).toLocaleString()}</div>
                                <div className="stat-label">{SELLER_DASHBOARD_UI.products.revenue}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">📊</div>
                                <div className="stat-value">{products.reduce((sum, p) => sum + p.stock, 0)}</div>
                                <div className="stat-label">{SELLER_DASHBOARD_UI.products.itemsInStock}</div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'products' && productView === 'list' && (
                        <div>
                            {products.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon">📦</div>
                                    <p className="empty-state-text">{SELLER_DASHBOARD_UI.products.emptyList}</p>
                                </div>
                            ) : (
                                <div className="product-grid">
                                    {products.map((product) => (
                                        <div key={product.id} className="product-card">
                                            <div className="product-card-image" style={product.image ? { padding: 0, overflow: 'hidden', position: 'relative' } : {}}>
                                                {product.image ? (
                                                    <Image
                                                        src={product.image}
                                                        alt={product.name}
                                                        fill
                                                        sizes="(max-width: 768px) 50vw, 25vw"
                                                        style={{ objectFit: 'cover' }}
                                                    />
                                                ) : (
                                                    product.category?.icon || '📦'
                                                )}
                                            </div>
                                            <div className="product-card-body">
                                                <div className="product-card-category">{product.category?.name}</div>
                                                <div className="product-card-name">{product.name}</div>
                                                <div className="product-card-price">
                                                    ₹{product.price.toLocaleString()}
                                                    <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>/{product.unit}</span>
                                                </div>
                                                <div className="product-card-meta">
                                                    <span>{formatUiString(SELLER_DASHBOARD_UI.products.minTemplate, { count: product.minOrder, unit: product.unit })}</span>
                                                    <span>{formatUiString(SELLER_DASHBOARD_UI.products.stockTemplate, { count: product.stock })}</span>
                                                </div>
                                                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                    <button className="btn btn-secondary btn-sm" onClick={() => openEditProduct(product)}>
                                                        {SELLER_DASHBOARD_UI.products.edit}
                                                    </button>
                                                    <button className="btn btn-danger btn-sm" onClick={() => deleteProduct(product.id)}>
                                                        {SELLER_DASHBOARD_UI.products.deleteIcon}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeSection === 'products' && productView === 'edit' && (
                        <div className="admin-editor-grid">
                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div className="admin-card-title">{SELLER_DASHBOARD_UI.products.imagesTitle}</div>
                                        <div className="admin-card-sub">{SELLER_DASHBOARD_UI.products.imagesSub}</div>
                                    </div>
                                    <div className="image-row">
                                        <label className="image-upload">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0] || null;
                                                    if (!file) return;
                                                    setImages((prev) => {
                                                        if (prev.length >= 5) return prev;
                                                        const preview = URL.createObjectURL(file);
                                                        return [...prev, { key: makeKey(), url: '', file, preview }];
                                                    });
                                                    e.currentTarget.value = '';
                                                }}
                                            />
                                            <div className="image-upload-inner">
                                                <div className="image-upload-icon">🖼️</div>
                                                <div className="image-upload-text">{SELLER_DASHBOARD_UI.products.upload}</div>
                                            </div>
                                        </label>

                                        {images.map((img) => (
                                            <div key={img.key} className="image-thumb" style={{ position: 'relative' }}>
                                                <Image
                                                    src={img.preview || img.url}
                                                    alt={SELLER_DASHBOARD_UI.products.imagePreviewAlt}
                                                    fill
                                                    sizes="120px"
                                                    style={{ objectFit: 'cover' }}
                                                />
                                                <button
                                                    type="button"
                                                    className="thumb-remove"
                                                    onClick={() => setImages((prev) => prev.filter((p) => p.key !== img.key))}
                                                    aria-label={SELLER_DASHBOARD_UI.products.removeImageAriaLabel}
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div className="admin-card-title">{SELLER_DASHBOARD_UI.products.basicInfoTitle}</div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.products.productNameLabel}</label>
                                        <input
                                            className="form-input"
                                            placeholder={SELLER_DASHBOARD_UI.products.productNamePlaceholder}
                                            value={productForm.name}
                                            onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                                        />
                                    </div>

                                    <div className="form-grid-2">
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.skuLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.products.skuPlaceholder}
                                                value={productForm.sku}
                                                onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.categoryLabel}</label>
                                            <select
                                                className="form-select"
                                                value={productForm.categoryId}
                                                onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                                            >
                                                <option value="">{SELLER_DASHBOARD_UI.products.selectCategory}</option>
                                                {props.categories.map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.icon ? `${cat.icon} ` : ''}{cat.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.products.descriptionLabel}</label>
                                        <textarea
                                            className="form-textarea"
                                            placeholder={SELLER_DASHBOARD_UI.products.descriptionPlaceholder}
                                            value={productForm.description}
                                            onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                                        />
                                    </div>
                                </section>

                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div className="admin-card-title">{SELLER_DASHBOARD_UI.products.technicalSpecsTitle}</div>
                                        <button className="link-btn" onClick={clearProductForm} type="button">{SELLER_DASHBOARD_UI.products.reset}</button>
                                    </div>

                                    <div className="form-grid-2">
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.materialLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.products.materialPlaceholder}
                                                value={productForm.material}
                                                onChange={(e) => setProductForm({ ...productForm, material: e.target.value })}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.soleTypeLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.products.soleTypePlaceholder}
                                                value={productForm.soleType}
                                                onChange={(e) => setProductForm({ ...productForm, soleType: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-grid-2">
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.weightLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.products.weightPlaceholder}
                                                value={productForm.weight}
                                                onChange={(e) => setProductForm({ ...productForm, weight: e.target.value })}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.products.originLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.products.originPlaceholder}
                                                value={productForm.origin}
                                                onChange={(e) => setProductForm({ ...productForm, origin: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </section>
                            </div>

                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div className="admin-card-title">{SELLER_DASHBOARD_UI.products.pricingTitle}</div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.products.minOrderLabel}</label>
                                        <div className="input-inline">
                                            <input
                                                className="form-input"
                                                type="number"
                                                min={1}
                                                value={productForm.minOrder}
                                                onChange={(e) => setProductForm({ ...productForm, minOrder: e.target.value })}
                                            />
                                            <div className="input-suffix">{productForm.unit.toUpperCase()}</div>
                                        </div>
                                    </div>

                                    <div className="pricing-grid">
                                        <div className="pricing-cell">
                                            <div className="pricing-label">{SELLER_DASHBOARD_UI.products.basePriceLabel}</div>
                                            <input
                                                className="pricing-value"
                                                type="number"
                                                step="0.01"
                                                placeholder={SELLER_DASHBOARD_UI.products.basePricePlaceholder}
                                                value={productForm.price}
                                                onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                                            />
                                        </div>
                                        <div className="pricing-cell">
                                            <div className="pricing-label">{SELLER_DASHBOARD_UI.products.profitCashLabel}</div>
                                            <input
                                                className="pricing-value"
                                                type="number"
                                                step="0.01"
                                                placeholder={SELLER_DASHBOARD_UI.products.profitCashPlaceholder}
                                                value={productForm.profitCash}
                                                onChange={(e) => setProductForm({ ...productForm, profitCash: e.target.value })}
                                            />
                                        </div>
                                        <div className="pricing-cell">
                                            <div className="pricing-label">{SELLER_DASHBOARD_UI.products.profitBorrowLabel}</div>
                                            <input
                                                className="pricing-value"
                                                type="number"
                                                step="0.01"
                                                placeholder={SELLER_DASHBOARD_UI.products.profitBorrowPlaceholder}
                                                value={productForm.profitBorrow}
                                                onChange={(e) => setProductForm({ ...productForm, profitBorrow: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group" style={{ marginTop: '1rem' }}>
                                        <label className="form-label">{SELLER_DASHBOARD_UI.products.unitLabel}</label>
                                        <select
                                            className="form-select"
                                            value={productForm.unit}
                                            onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                                        >
                                            <option value="pairs">{SELLER_DASHBOARD_UI.products.unitPairs}</option>
                                            <option value="piece">{SELLER_DASHBOARD_UI.products.unitPiece}</option>
                                            <option value="kg">{SELLER_DASHBOARD_UI.products.unitKg}</option>
                                            <option value="box">{SELLER_DASHBOARD_UI.products.unitBox}</option>
                                            <option value="pack">{SELLER_DASHBOARD_UI.products.unitPack}</option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.products.initialStockLabel}</label>
                                        <input
                                            className="form-input"
                                            type="number"
                                            min={0}
                                            value={productForm.stock}
                                            onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                                        />
                                    </div>
                                </section>

                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div className="admin-card-title">{SELLER_DASHBOARD_UI.products.articlesTitle}</div>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            type="button"
                                            onClick={() =>
                                                setVariants((prev) => [
                                                    ...prev,
                                                    {
                                                        key: makeKey(),
                                                        name: '',
                                                        stock: '0',
                                                        imageUrl: '',
                                                        imageFile: null,
                                                        imagePreview: '',
                                                        sizes: [],
                                                    },
                                                ])
                                            }
                                        >
                                            {SELLER_DASHBOARD_UI.products.addArticle}
                                        </button>
                                    </div>

                                    {variants.length === 0 ? (
                                        <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                                            <div className="empty-state-icon">🧩</div>
                                            <p className="empty-state-text">{SELLER_DASHBOARD_UI.products.emptyVariants}</p>
                                        </div>
                                    ) : (
                                        variants.map((v) => (
                                            <div key={v.key} className="variant-card">
                                                <label className="variant-photo" style={{ cursor: 'pointer', overflow: 'hidden', position: 'relative' }}>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        style={{ display: 'none' }}
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0] || null;
                                                            if (!file) return;
                                                            const preview = URL.createObjectURL(file);
                                                            setVariants((prev) =>
                                                                prev.map((pv) =>
                                                                    pv.key === v.key
                                                                        ? { ...pv, imageFile: file, imagePreview: preview }
                                                                        : pv
                                                                )
                                                            );
                                                            e.currentTarget.value = '';
                                                        }}
                                                    />
                                                    {v.imagePreview ? (
                                                        <Image
                                                            src={v.imagePreview}
                                                            alt={SELLER_DASHBOARD_UI.products.variantImageAlt}
                                                            fill
                                                            sizes="96px"
                                                            style={{ objectFit: 'cover' }}
                                                        />
                                                    ) : (
                                                        SELLER_DASHBOARD_UI.products.photoFallback
                                                    )}
                                                </label>

                                                <div className="variant-body">
                                                    <div className="variant-row">
                                                        <div>
                                                            <div className="variant-label">{SELLER_DASHBOARD_UI.products.variantNameLabel}</div>
                                                            <input
                                                                className="form-input"
                                                                placeholder={SELLER_DASHBOARD_UI.products.variantNamePlaceholder}
                                                                value={v.name}
                                                                onChange={(e) =>
                                                                    setVariants((prev) =>
                                                                        prev.map((pv) => (pv.key === v.key ? { ...pv, name: e.target.value } : pv))
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                        <div>
                                                            <div className="variant-label">{SELLER_DASHBOARD_UI.products.variantStockLabel}</div>
                                                            <input
                                                                className="form-input"
                                                                type="number"
                                                                min={0}
                                                                value={v.stock}
                                                                onChange={(e) =>
                                                                    setVariants((prev) =>
                                                                        prev.map((pv) => (pv.key === v.key ? { ...pv, stock: e.target.value } : pv))
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="variant-label" style={{ marginTop: '0.75rem' }}>{SELLER_DASHBOARD_UI.products.variantSizesLabel}</div>
                                                    <div className="chip-row">
                                                        {v.sizes.map((s) => (
                                                            <button
                                                                key={s}
                                                                type="button"
                                                                className="chip"
                                                                onClick={() =>
                                                                    setVariants((prev) =>
                                                                        prev.map((pv) =>
                                                                            pv.key === v.key
                                                                                ? { ...pv, sizes: pv.sizes.filter((x) => x !== s) }
                                                                                : pv
                                                                        )
                                                                    )
                                                                }
                                                                aria-label={formatUiString(SELLER_DASHBOARD_UI.products.removeSizeAriaLabelTemplate, { size: s })}
                                                            >
                                                                {s} ×
                                                            </button>
                                                        ))}
                                                    </div>

                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <button
                                                            className="link-btn"
                                                            type="button"
                                                            onClick={() => {
                                                                const size = prompt(SELLER_DASHBOARD_UI.products.sizePrompt);
                                                                if (!size) return;
                                                                const trimmed = size.trim();
                                                                if (!trimmed) return;
                                                                setVariants((prev) =>
                                                                    prev.map((pv) =>
                                                                        pv.key === v.key
                                                                            ? { ...pv, sizes: Array.from(new Set([...pv.sizes, trimmed])) }
                                                                            : pv
                                                                    )
                                                                );
                                                            }}
                                                        >
                                                            {SELLER_DASHBOARD_UI.products.addSize}
                                                        </button>

                                                        <button
                                                            className="link-btn"
                                                            type="button"
                                                            onClick={() => setVariants((prev) => prev.filter((pv) => pv.key !== v.key))}
                                                        >
                                                            {SELLER_DASHBOARD_UI.products.remove}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </section>
                            </div>
                        </div>
                    )}

                    {activeSection === 'orders' && (
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>{SELLER_DASHBOARD_UI.products.tableOrderId}</th>
                                        <th>{SELLER_DASHBOARD_UI.products.tableBuyer}</th>
                                        <th>{SELLER_DASHBOARD_UI.products.tableTotal}</th>
                                        <th>{SELLER_DASHBOARD_UI.products.tableStatus}</th>
                                        <th>{SELLER_DASHBOARD_UI.products.tableDate}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => (
                                        <tr key={order.id}>
                                            <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{order.id.slice(0, 8)}...</td>
                                            <td>{order.buyer?.name}</td>
                                            <td style={{ fontWeight: 600 }}>₹{order.total.toLocaleString()}</td>
                                            <td>
                                                <span className={`status-badge status-${order.status.toLowerCase()}`}>{order.status}</span>
                                            </td>
                                            <td className="text-secondary text-sm">{new Date(order.createdAt).toLocaleDateString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeSection === 'customers' && (
                        <div className="admin-editor-grid">
                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div>
                                            <div className="admin-card-title">{SELLER_DASHBOARD_UI.customers.addNewTitle}</div>
                                            <div className="admin-card-sub">{SELLER_DASHBOARD_UI.customers.subtitle}</div>
                                        </div>
                                        <button className="link-btn" type="button" onClick={clearCustomerForm}>
                                            {SELLER_DASHBOARD_UI.customers.reset}
                                        </button>
                                    </div>

                                    <div className="customer-photo-row">
                                        <label className="customer-photo" aria-label={SELLER_DASHBOARD_UI.customers.uploadCustomerPhotoAriaLabel} style={{ position: 'relative' }}>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0] || null;
                                                    if (!file) return;
                                                    const preview = URL.createObjectURL(file);
                                                    setCustomerPhoto({ file, preview });
                                                    e.currentTarget.value = '';
                                                }}
                                            />
                                            {customerPhoto.preview ? (
                                                <Image
                                                    src={customerPhoto.preview}
                                                    alt={SELLER_DASHBOARD_UI.customers.customerPhotoAlt}
                                                    fill
                                                    sizes="96px"
                                                    style={{ objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <div className="customer-photo-inner">
                                                    <div style={{ fontSize: '1.3rem' }}>📷</div>
                                                    <div style={{ fontSize: '0.75rem' }}>{SELLER_DASHBOARD_UI.customers.photoLabel}</div>
                                                </div>
                                            )}
                                        </label>

                                        <div style={{ minWidth: 0 }}>
                                            <div className="form-group" style={{ marginBottom: 0 }}>
                                                <label className="form-label">{SELLER_DASHBOARD_UI.customers.customerTypeLabel}</label>
                                                <div className="segmented">
                                                    <button
                                                        type="button"
                                                        className={`segmented-btn ${customerForm.type === CUSTOMER_TYPES.CASH ? 'active' : ''}`}
                                                        onClick={() => setCustomerForm((p) => ({ ...p, type: CUSTOMER_TYPES.CASH }))}
                                                    >
                                                        {SELLER_DASHBOARD_UI.customers.cash}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`segmented-btn ${customerForm.type === CUSTOMER_TYPES.BORROWER ? 'active' : ''}`}
                                                        onClick={() => setCustomerForm((p) => ({ ...p, type: CUSTOMER_TYPES.BORROWER }))}
                                                    >
                                                        {SELLER_DASHBOARD_UI.customers.borrower}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.customers.customerNameLabel}</label>
                                        <input
                                            className="form-input"
                                            placeholder={SELLER_DASHBOARD_UI.customers.namePlaceholder}
                                            value={customerForm.name}
                                            onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                                        />
                                    </div>

                                    <div className="form-grid-2">
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.customers.phoneLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.customers.phonePlaceholder}
                                                value={customerForm.phone}
                                                onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">{SELLER_DASHBOARD_UI.customers.addressLabel}</label>
                                            <input
                                                className="form-input"
                                                placeholder={SELLER_DASHBOARD_UI.customers.addressPlaceholder}
                                                value={customerForm.address}
                                                onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                                        <button className="btn btn-secondary" type="button" onClick={clearCustomerForm} disabled={savingCustomer}>
                                            {SELLER_DASHBOARD_UI.customers.cancel}
                                        </button>
                                        <button className="btn btn-primary" type="button" onClick={handleCustomerSubmit} disabled={savingCustomer}>
                                            {savingCustomer ? SELLER_DASHBOARD_UI.settings.saving : SELLER_DASHBOARD_UI.customers.saveCustomer}
                                        </button>
                                    </div>
                                </section>

                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div>
                                            <div className="admin-card-title">{SELLER_DASHBOARD_UI.customers.listTitle}</div>
                                            <div className="admin-card-sub">{formatUiString(SELLER_DASHBOARD_UI.customers.totalTemplate, { count: customers.length })}</div>
                                        </div>
                                    </div>

                                    {customers.length === 0 ? (
                                        <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                                            <div className="empty-state-icon">👥</div>
                                            <p className="empty-state-text">{SELLER_DASHBOARD_UI.customers.emptyList}</p>
                                        </div>
                                    ) : (
                                        <div className="customer-list">
                                            {customers.slice(0, 8).map((c) => (
                                                <div key={c.id} className="customer-row">
                                                    <div className="customer-row-left">
                                                        <div className="customer-avatar" style={c.photoUrl ? { position: 'relative' } : {}}>
                                                            {c.photoUrl ? (
                                                                <Image
                                                                    src={c.photoUrl}
                                                                    alt={c.name}
                                                                    fill
                                                                    sizes="40px"
                                                                    style={{ objectFit: 'cover' }}
                                                                />
                                                            ) : '👤'}
                                                        </div>
                                                        <div style={{ minWidth: 0 }}>
                                                            <div className="customer-name">{c.name}</div>
                                                            <div className="customer-sub text-secondary text-sm">
                                                                {(c.phone || SELLER_DASHBOARD_UI.customers.defaultValue)}{c.address ? ` • ${c.address}` : ''}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className={`customer-badge ${c.type === CUSTOMER_TYPES.BORROWER ? 'borrower' : 'cash'}`}>{c.type}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            </div>

                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div>
                                            <div className="admin-card-title">{SELLER_DASHBOARD_UI.customers.onboardingTitle}</div>
                                            <div className="admin-card-sub">{SELLER_DASHBOARD_UI.customers.onboardingSubtitle}</div>
                                        </div>
                                    </div>

                                    <div className="text-secondary" style={{ lineHeight: 1.65 }}>
                                        <div className="font-bold" style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                                            {SELLER_DASHBOARD_UI.customers.onboardingTipsTitle}
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                                            <li>{SELLER_DASHBOARD_UI.customers.onboardingTipName}</li>
                                            <li>{SELLER_DASHBOARD_UI.customers.onboardingTipPhone}</li>
                                            <li>{SELLER_DASHBOARD_UI.customers.onboardingTipType}</li>
                                            <li>{SELLER_DASHBOARD_UI.customers.onboardingTipAddress}</li>
                                        </ul>
                                    </div>
                                </section>
                            </div>
                        </div>
                    )}

                    {activeSection === 'settings' && (
                        <div className="admin-editor-grid">
                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div>
                                            <div className="admin-card-title">{SELLER_DASHBOARD_UI.settings.storeSettings}</div>
                                            <div className="admin-card-sub">{SELLER_DASHBOARD_UI.settings.storeSettingsSubtitle}</div>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">{SELLER_DASHBOARD_UI.settings.storeVisibilityLabel}</label>
                                        <div className="segmented">
                                            <button
                                                type="button"
                                                className={`segmented-btn ${storePublic ? '' : 'active'}`}
                                                onClick={() => setStorePublic(false)}
                                            >
                                                {SELLER_DASHBOARD_UI.settings.privateMode}
                                            </button>
                                            <button
                                                type="button"
                                                className={`segmented-btn ${storePublic ? 'active' : ''}`}
                                                onClick={() => setStorePublic(true)}
                                            >
                                                {SELLER_DASHBOARD_UI.settings.publicMode}
                                            </button>
                                        </div>
                                        <div className="text-secondary text-sm" style={{ marginTop: '0.5rem', lineHeight: 1.5 }}>
                                            {storePublic
                                                ? SELLER_DASHBOARD_UI.settings.publicDescription
                                                : SELLER_DASHBOARD_UI.settings.privateDescription}
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <button
                                            className="btn btn-primary"
                                            type="button"
                                            disabled={savingSettings}
                                            onClick={async () => {
                                                try {
                                                    setSavingSettings(true);
                                                    const res = await fetch(API_ENDPOINTS.resources.sellerSettings, {
                                                        method: 'PUT',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({ [SELLER_SETTINGS_KEYS.storePublic]: storePublic }),
                                                    });
                                                    const data = await res.json();
                                                    if (!res.ok) throw new Error(data.error || SELLER_DASHBOARD_UI.settings.fallbackSaveError);
                                                    setMessage({ type: 'success', text: SELLER_DASHBOARD_UI.settings.successSaved });
                                                    scheduleMessageClear(2000);
                                                } catch (err: unknown) {
                                                    const msg = err instanceof Error ? err.message : SELLER_DASHBOARD_UI.settings.fallbackSaveError;
                                                    setMessage({ type: 'error', text: msg });
                                                } finally {
                                                    setSavingSettings(false);
                                                }
                                            }}
                                        >
                                            {savingSettings ? SELLER_DASHBOARD_UI.settings.saving : SELLER_DASHBOARD_UI.settings.saveSettings}
                                        </button>
                                    </div>
                                </section>
                            </div>

                            <div className="admin-col">
                                <section className="admin-card">
                                    <div className="admin-card-head">
                                        <div>
                                            <div className="admin-card-title">{SELLER_DASHBOARD_UI.settings.pricingWorksTitle}</div>
                                            <div className="admin-card-sub">{SELLER_DASHBOARD_UI.settings.pricingWorksSubtitle}</div>
                                        </div>
                                    </div>

                                    <div className="text-secondary" style={{ lineHeight: 1.65 }}>
                                        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                                            <li>{SELLER_DASHBOARD_UI.settings.pricingPublicTip}</li>
                                            <li>{SELLER_DASHBOARD_UI.settings.pricingPrivateTip}</li>
                                            <li>{SELLER_DASHBOARD_UI.settings.pricingCashTip}</li>
                                            <li>{SELLER_DASHBOARD_UI.settings.pricingBorrowerTip}</li>
                                        </ul>
                                    </div>
                                </section>
                            </div>
                        </div>
                    )}

                    {activeSection === 'reports' && (
                        <div className="empty-state">
                            <div className="empty-state-icon">🛠️</div>
                            <p className="empty-state-text">{SELLER_DASHBOARD_UI.reports.notImplemented}</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
    /* c8 ignore stop */
}
