'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { API_ENDPOINTS, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { AppUser, CartItem, Category, Order, Product } from '@/lib/types';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

export function BuyerDashboard(props: { initialUser: AppUser }) {
    const router = useRouter();

    const [user, setUser] = useState<AppUser>(props.initialUser);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('products');
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showCart, setShowCart] = useState(false);
    const [switchingRole, setSwitchingRole] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchProducts = useCallback(async () => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (selectedCategory) params.set('category', selectedCategory);
        const res = await fetch(`${API_ENDPOINTS.resources.products}?${params}`);
        const data = await res.json();
        if (res.ok) setProducts(data.products);
    }, [search, selectedCategory]);

    const fetchOrders = useCallback(async () => {
        const res = await fetch(API_ENDPOINTS.resources.orders);
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    useEffect(() => {
        async function init() {
            const catRes = await fetch(API_ENDPOINTS.resources.categories);
            const catData = await catRes.json();
            if (catRes.ok) setCategories(catData.categories);

            setLoading(false);
        }
        init();
    }, []);

    useEffect(() => {
        fetchProducts();
        fetchOrders();
    }, [fetchProducts, fetchOrders, search, selectedCategory]);

    const handleLogout = async () => {
        await fetch(API_ENDPOINTS.auth.logout, { method: 'POST' });
        router.push(ROUTES.login);
    };

    const handleSwitchRole = async () => {
        try {
            setSwitchingRole(true);
            const res = await fetch(API_ENDPOINTS.auth.switchRole, { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || BUYER_DASHBOARD_UI.messages.fallbackSwitchRoleError);
            setUser(data.user);
            window.location.href = ROUTES.dashboard;
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : BUYER_DASHBOARD_UI.messages.fallbackSwitchRoleError;
            setMessage({ type: 'error', text: msg });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        } finally {
            setSwitchingRole(false);
        }
    };

    const addToCart = (product: Product) => {
        setCart((prev) => {
            const existing = prev.find((item) => item.product.id === product.id);
            if (existing) {
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + product.minOrder }
                        : item
                );
            }
            return [...prev, { product, quantity: product.minOrder }];
        });
        setMessage({
            type: 'success',
            text: formatUiString(BUYER_DASHBOARD_UI.messages.cartAddedTemplate, { name: product.name }),
        });
        setTimeout(() => setMessage({ type: '', text: '' }), 2000);
    };

    const updateCartQty = (productId: string, delta: number) => {
        setCart((prev) =>
            prev.map((item) => {
                if (item.product.id === productId) {
                    const newQty = item.quantity + delta;
                    if (newQty < item.product.minOrder) return item;
                    return { ...item, quantity: newQty };
                }
                return item;
            })
        );
    };

    const removeFromCart = (productId: string) => {
        setCart((prev) => prev.filter((item) => item.product.id !== productId));
    };

    const cartHasLockedPrice = cart.some((item) => !item.product.priceVisible);
    const cartTotal = cartHasLockedPrice ? 0 : cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    const placeOrder = async () => {
        try {
            const res = await fetch(API_ENDPOINTS.resources.orders, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })) }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setCart([]);
            setShowCart(false);
            setActiveTab('orders');
            fetchOrders();
            fetchProducts();
            setMessage({ type: 'success', text: BUYER_DASHBOARD_UI.messages.orderPlaced });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : BUYER_DASHBOARD_UI.messages.fallbackPlaceOrderError;
            setMessage({ type: 'error', text: msg });
        }
    };

    if (loading) {
        return (
            <div className="loading" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    /* c8 ignore start */
    return (
        <div>
            <nav className="navbar">
                <div className="navbar-brand">
                    <span>{BUYER_DASHBOARD_UI.nav.brandIcon}</span> {BUYER_DASHBOARD_UI.nav.brandName}
                </div>
                <div className="navbar-nav">
                    <button
                        className={`nav-link ${activeTab === 'products' ? 'active' : ''}`}
                        onClick={() => setActiveTab('products')}
                    >
                        {BUYER_DASHBOARD_UI.nav.browseTab}
                    </button>
                    <button
                        className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
                        onClick={() => setActiveTab('orders')}
                    >
                        {BUYER_DASHBOARD_UI.nav.ordersTab}
                    </button>
                    <button className="nav-link" onClick={() => setShowCart(true)}>
                        {BUYER_DASHBOARD_UI.nav.cartButton} {cart.length > 0 && <span className="cart-count">{cart.length}</span>}
                    </button>
                    <div className="nav-user">
                        <span>{user.name}</span>
                        <span className="role-badge role-buyer">{user.role}</span>
                    </div>
                    <button className="nav-link" onClick={handleSwitchRole} disabled={switchingRole}>
                        {switchingRole ? BUYER_DASHBOARD_UI.nav.switchingRole : BUYER_DASHBOARD_UI.nav.switchToSeller}
                    </button>
                    <button className="nav-link" onClick={handleLogout}>
                        {BUYER_DASHBOARD_UI.nav.logout}
                    </button>
                </div>
            </nav>

            <div className="container fade-in">
                {message.text && (
                    <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                        {message.text}
                    </div>
                )}

                {activeTab === 'products' && (
                    <div>
                        <div className="flex-between mb-3">
                            <div className="page-header" style={{ marginBottom: 0 }}>
                                <h1 className="page-title">{BUYER_DASHBOARD_UI.products.title}</h1>
                                <p className="page-subtitle">{BUYER_DASHBOARD_UI.products.subtitle}</p>
                            </div>
                        </div>

                        <div className="search-bar">
                            <div className="search-input-wrapper">
                                <span className="search-icon">🔍</span>
                                <input
                                    type="text"
                                    className="search-input"
                                    placeholder={BUYER_DASHBOARD_UI.products.searchPlaceholder}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="categories-bar">
                            <button
                                className={`category-chip ${selectedCategory === '' ? 'active' : ''}`}
                                onClick={() => setSelectedCategory('')}
                            >
                                {BUYER_DASHBOARD_UI.products.allCategory}
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                                    onClick={() => setSelectedCategory(cat.id)}
                                >
                                    {cat.icon} {cat.name}
                                </button>
                            ))}
                        </div>

                        {products.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">📦</div>
                                <p className="empty-state-text">{BUYER_DASHBOARD_UI.products.emptyTitle}</p>
                            </div>
                        ) : (
                            <div className="product-grid">
                                {products.map((product) => (
                                    <div key={product.id} className="product-card">
                                        <div
                                            className="product-card-image"
                                            style={product.image ? { padding: 0, overflow: 'hidden', position: 'relative' } : {}}
                                        >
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
                                            {product.priceVisible ? (
                                                <div className="product-card-price">
                                                    ₹{product.price.toLocaleString()}
                                                    <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>/{product.unit}</span>
                                                </div>
                                            ) : (
                                                <div className="text-secondary text-sm" style={{ marginTop: '0.35rem' }}>
                                                    {BUYER_DASHBOARD_UI.products.lockedPriceMessage}
                                                </div>
                                            )}
                                            <div className="product-card-meta">
                                                <span>
                                                    {formatUiString(BUYER_DASHBOARD_UI.products.minTemplate, { count: product.minOrder, unit: product.unit })}
                                                </span>
                                                <span>{formatUiString(BUYER_DASHBOARD_UI.products.stockTemplate, { count: product.stock })}</span>
                                            </div>
                                            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                <button
                                                    className="btn btn-primary btn-sm w-full"
                                                    onClick={() => addToCart(product)}
                                                    disabled={product.stock === 0 || !product.priceVisible}
                                                >
                                                    {product.stock === 0
                                                        ? BUYER_DASHBOARD_UI.products.outOfStock
                                                        : !product.priceVisible
                                                            ? BUYER_DASHBOARD_UI.products.requestAccess
                                                            : BUYER_DASHBOARD_UI.products.addToCart}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'orders' && (
                    <div>
                        <div className="page-header">
                            <h1 className="page-title">{BUYER_DASHBOARD_UI.orders.title}</h1>
                            <p className="page-subtitle">{BUYER_DASHBOARD_UI.orders.subtitle}</p>
                        </div>

                        {orders.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">📋</div>
                                <p className="empty-state-text">{BUYER_DASHBOARD_UI.orders.emptyTitle}</p>
                            </div>
                        ) : (
                            <div className="table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>{BUYER_DASHBOARD_UI.orders.tableOrderId}</th>
                                            <th>{BUYER_DASHBOARD_UI.orders.tableItems}</th>
                                            <th>{BUYER_DASHBOARD_UI.orders.tableTotal}</th>
                                            <th>{BUYER_DASHBOARD_UI.orders.tableStatus}</th>
                                            <th>{BUYER_DASHBOARD_UI.orders.tableDate}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map((order) => (
                                            <tr key={order.id}>
                                                <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                    {order.id.slice(0, 8)}...
                                                </td>
                                                <td>{formatUiString(BUYER_DASHBOARD_UI.orders.itemsCountTemplate, { count: order.items.length })}</td>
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
                    </div>
                )}
            </div>

            {showCart && (
                <>
                    <div className="modal-overlay" onClick={() => setShowCart(false)} />
                    <div className="cart-sidebar">
                        <div className="cart-header">
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{BUYER_DASHBOARD_UI.cart.title}</h2>
                            <button className="btn btn-secondary btn-sm" onClick={() => setShowCart(false)}>
                                {BUYER_DASHBOARD_UI.cart.closeButton}
                            </button>
                        </div>
                        <div className="cart-items">
                            {cart.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon">🛒</div>
                                    <p className="empty-state-text">{BUYER_DASHBOARD_UI.cart.emptyTitle}</p>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div key={item.product.id} className="cart-item">
                                        <div className="cart-item-info">
                                            <div className="cart-item-name">{item.product.name}</div>
                                            <div className="cart-item-price">
                                                {item.product.priceVisible
                                                    ? formatUiString(BUYER_DASHBOARD_UI.products.pricePerUnitTemplate, {
                                                        price: item.product.price.toLocaleString(),
                                                        unit: item.product.unit,
                                                    })
                                                    : BUYER_DASHBOARD_UI.cart.lockedPrice}
                                            </div>
                                            <div className="cart-item-qty">
                                                <button onClick={() => updateCartQty(item.product.id, -1)}>{BUYER_DASHBOARD_UI.cart.decrement}</button>
                                                <span>{item.quantity}</span>
                                                <button onClick={() => updateCartQty(item.product.id, 1)}>{BUYER_DASHBOARD_UI.cart.increment}</button>
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                                                {item.product.priceVisible
                                                    ? formatUiString(BUYER_DASHBOARD_UI.cart.priceTotalTemplate, {
                                                        total: (item.product.price * item.quantity).toLocaleString(),
                                                    })
                                                    : BUYER_DASHBOARD_UI.cart.unpricedTotal}
                                            </div>
                                            <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(item.product.id)}>
                                                {BUYER_DASHBOARD_UI.cart.removeIcon}
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {cart.length > 0 && (
                            <div className="cart-footer">
                                <div className="cart-total">
                                    <span>{BUYER_DASHBOARD_UI.cart.totalLabel}</span>
                                    <span
                                        style={{
                                            background: 'var(--accent-gradient)',
                                            WebkitBackgroundClip: 'text',
                                            WebkitTextFillColor: 'transparent',
                                        }}
                                    >
                                            {cartHasLockedPrice
                                                ? BUYER_DASHBOARD_UI.cart.unpricedTotal
                                                : formatUiString(BUYER_DASHBOARD_UI.cart.priceTotalTemplate, { total: cartTotal.toLocaleString() })}
                                    </span>
                                </div>
                                <button
                                    className="btn btn-primary w-full btn-lg"
                                    onClick={placeOrder}
                                        disabled={cartHasLockedPrice}
                                >
                                    {BUYER_DASHBOARD_UI.cart.placeOrder}
                                </button>
                                    {cartHasLockedPrice && (
                                        <div className="text-secondary text-sm" style={{ marginTop: '0.5rem' }}>
                                            {BUYER_DASHBOARD_UI.cart.removeLockedItemsHint}
                                        </div>
                                    )}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
    /* c8 ignore stop */
}
