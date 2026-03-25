'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface User {
    userId: string;
    email?: string | null;
    phone?: string | null;
    name: string;
    role: string;
}

interface Category {
    id: string;
    name: string;
    icon: string;
    _count: { products: number };
}

interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    priceVisible?: boolean;
    priceMode?: 'BASE' | 'CASH' | 'BORROWER' | null;
    minOrder: number;
    unit: string;
    stock: number;
    image: string | null;
    category: { id: string; name: string; icon?: string };
    seller: { id: string; name: string };
}

interface OrderItem {
    id: string;
    quantity: number;
    price: number;
    product: Product;
}

interface Order {
    id: string;
    status: string;
    total: number;
    createdAt: string;
    buyer: { id: string; name: string; email: string; phone?: string; address?: string };
    items: OrderItem[];
}

interface CartItem {
    product: Product;
    quantity: number;
}

export function BuyerDashboard(props: { initialUser: User }) {
    const router = useRouter();

    const [user, setUser] = useState<User>(props.initialUser);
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
        const res = await fetch(`/api/products?${params}`);
        const data = await res.json();
        if (res.ok) setProducts(data.products);
    }, [search, selectedCategory]);

    const fetchOrders = useCallback(async () => {
        const res = await fetch('/api/orders');
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    useEffect(() => {
        async function init() {
            const catRes = await fetch('/api/categories');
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
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    const handleSwitchRole = async () => {
        try {
            setSwitchingRole(true);
            const res = await fetch('/api/auth/switch-role', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to switch role');
            setUser(data.user);
            window.location.href = '/dashboard';
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to switch role';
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
        setMessage({ type: 'success', text: `${product.name} added to cart` });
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
            const res = await fetch('/api/orders', {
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
            setMessage({ type: 'success', text: 'Order placed successfully!' });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to place order';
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
                    <span>🏪</span> WholesaleHub
                </div>
                <div className="navbar-nav">
                    <button
                        className={`nav-link ${activeTab === 'products' ? 'active' : ''}`}
                        onClick={() => setActiveTab('products')}
                    >
                        🛍️ Browse
                    </button>
                    <button
                        className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
                        onClick={() => setActiveTab('orders')}
                    >
                        📋 Orders
                    </button>
                    <button className="nav-link" onClick={() => setShowCart(true)}>
                        🛒 Cart {cart.length > 0 && <span className="cart-count">{cart.length}</span>}
                    </button>
                    <div className="nav-user">
                        <span>{user.name}</span>
                        <span className="role-badge role-buyer">{user.role}</span>
                    </div>
                    <button className="nav-link" onClick={handleSwitchRole} disabled={switchingRole}>
                        {switchingRole ? 'Switching…' : 'Switch to Seller'}
                    </button>
                    <button className="nav-link" onClick={handleLogout}>
                        Logout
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
                                <h1 className="page-title">Browse Products</h1>
                                <p className="page-subtitle">Find wholesale products from trusted sellers</p>
                            </div>
                        </div>

                        <div className="search-bar">
                            <div className="search-input-wrapper">
                                <span className="search-icon">🔍</span>
                                <input
                                    type="text"
                                    className="search-input"
                                    placeholder="Search products..."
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
                                All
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
                                <p className="empty-state-text">No products found</p>
                            </div>
                        ) : (
                            <div className="product-grid">
                                {products.map((product) => (
                                    <div key={product.id} className="product-card">
                                        <div
                                            className="product-card-image"
                                            style={product.image ? { padding: 0, overflow: 'hidden' } : {}}
                                        >
                                            {product.image ? (
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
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
                                                    🔒 Price visible only to approved customers
                                                </div>
                                            )}
                                            <div className="product-card-meta">
                                                <span>
                                                    Min: {product.minOrder} {product.unit}s
                                                </span>
                                                <span>Stock: {product.stock}</span>
                                            </div>
                                            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                <button
                                                    className="btn btn-primary btn-sm w-full"
                                                    onClick={() => addToCart(product)}
                                                    disabled={product.stock === 0 || !product.priceVisible}
                                                >
                                                    {product.stock === 0 ? 'Out of Stock' : !product.priceVisible ? 'Request Access' : '🛒 Add to Cart'}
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
                            <h1 className="page-title">My Orders</h1>
                            <p className="page-subtitle">Track your order history</p>
                        </div>

                        {orders.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">📋</div>
                                <p className="empty-state-text">No orders yet</p>
                            </div>
                        ) : (
                            <div className="table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Order ID</th>
                                            <th>Items</th>
                                            <th>Total</th>
                                            <th>Status</th>
                                            <th>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map((order) => (
                                            <tr key={order.id}>
                                                <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                    {order.id.slice(0, 8)}...
                                                </td>
                                                <td>{`${order.items.length} item(s)`}</td>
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
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>🛒 Shopping Cart</h2>
                            <button className="btn btn-secondary btn-sm" onClick={() => setShowCart(false)}>
                                ✕
                            </button>
                        </div>
                        <div className="cart-items">
                            {cart.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon">🛒</div>
                                    <p className="empty-state-text">Your cart is empty</p>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div key={item.product.id} className="cart-item">
                                        <div className="cart-item-info">
                                            <div className="cart-item-name">{item.product.name}</div>
                                            <div className="cart-item-price">
                                                {item.product.priceVisible ? `₹${item.product.price.toLocaleString()}/${item.product.unit}` : '🔒 Price locked'}
                                            </div>
                                            <div className="cart-item-qty">
                                                <button onClick={() => updateCartQty(item.product.id, -1)}>−</button>
                                                <span>{item.quantity}</span>
                                                <button onClick={() => updateCartQty(item.product.id, 1)}>+</button>
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                                                {item.product.priceVisible ? `₹${(item.product.price * item.quantity).toLocaleString()}` : '—'}
                                            </div>
                                            <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(item.product.id)}>
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {cart.length > 0 && (
                            <div className="cart-footer">
                                <div className="cart-total">
                                    <span>Total</span>
                                    <span
                                        style={{
                                            background: 'var(--accent-gradient)',
                                            WebkitBackgroundClip: 'text',
                                            WebkitTextFillColor: 'transparent',
                                        }}
                                    >
                                            {cartHasLockedPrice ? '—' : `₹${cartTotal.toLocaleString()}`}
                                    </span>
                                </div>
                                <button
                                    className="btn btn-primary w-full btn-lg"
                                    onClick={placeOrder}
                                        disabled={cartHasLockedPrice}
                                >
                                    Place Order
                                </button>
                                    {cartHasLockedPrice && (
                                        <div className="text-secondary text-sm" style={{ marginTop: '0.5rem' }}>
                                            Remove locked items before checkout.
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
