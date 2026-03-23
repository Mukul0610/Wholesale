'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { SellerDashboard } from './SellerDashboard';

interface User {
    userId: string;
    email: string;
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

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('products');
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showCart, setShowCart] = useState(false);
    const [showProductModal, setShowProductModal] = useState(false);
    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [productForm, setProductForm] = useState({
        name: '', description: '', price: '', minOrder: '1', unit: 'piece', stock: '0', categoryId: '', image: ''
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [uploading, setUploading] = useState(false);
    const [switchingRole, setSwitchingRole] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchProducts = useCallback(async () => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (selectedCategory) params.set('category', selectedCategory);
        if (user?.role === 'SELLER') params.set('sellerId', user.userId);
        const res = await fetch(`/api/products?${params}`);
        const data = await res.json();
        if (res.ok) setProducts(data.products);
    }, [search, selectedCategory, user]);

    const fetchOrders = useCallback(async () => {
        const res = await fetch('/api/orders');
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    useEffect(() => {
        async function init() {
            const res = await fetch('/api/auth/me');
            const data = await res.json();
            if (!res.ok || !data.user) {
                router.push('/login');
                return;
            }
            setUser(data.user);

            const catRes = await fetch('/api/categories');
            const catData = await catRes.json();
            if (catRes.ok) setCategories(catData.categories);

            setLoading(false);
        }
        init();
    }, [router]);

    useEffect(() => {
        if (user) {
            fetchProducts();
            fetchOrders();
        }
    }, [user, search, selectedCategory, fetchProducts, fetchOrders]);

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
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to switch role';
            setMessage({ type: 'error', text: msg });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        } finally {
            setSwitchingRole(false);
        }
    };

    const addToCart = (product: Product) => {
        setCart(prev => {
            const existing = prev.find(item => item.product.id === product.id);
            if (existing) {
                return prev.map(item =>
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
        setCart(prev => prev.map(item => {
            if (item.product.id === productId) {
                const newQty = item.quantity + delta;
                if (newQty < item.product.minOrder) return item;
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const removeFromCart = (productId: string) => {
        setCart(prev => prev.filter(item => item.product.id !== productId));
    };

    const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    const placeOrder = async () => {
        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: cart.map(item => ({ productId: item.product.id, quantity: item.quantity })) }),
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

    const handleProductSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            let imageUrl = productForm.image;

            // Upload image to R2 first if a new file was picked
            if (imageFile) {
                setUploading(true);
                const fd = new FormData();
                fd.append('file', imageFile);
                const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
                const upData = await upRes.json();
                if (!upRes.ok) throw new Error(upData.error || 'Upload failed');
                imageUrl = upData.url;
                setUploading(false);
            }

            const url = editProduct ? `/api/products/${editProduct.id}` : '/api/products';
            const method = editProduct ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...productForm, image: imageUrl }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setShowProductModal(false);
            setEditProduct(null);
            setProductForm({ name: '', description: '', price: '', minOrder: '1', unit: 'piece', stock: '0', categoryId: '', image: '' });
            setImageFile(null);
            setImagePreview('');
            fetchProducts();
            setMessage({ type: 'success', text: editProduct ? 'Product updated!' : 'Product created!' });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        } catch (err: unknown) {
            setUploading(false);
            const msg = err instanceof Error ? err.message : 'Failed to save product';
            setMessage({ type: 'error', text: msg });
        }
    };

    const deleteProduct = async (id: string) => {
        if (!confirm('Delete this product?')) return;
        try {
            const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete');
            fetchProducts();
            setMessage({ type: 'success', text: 'Product deleted' });
            setTimeout(() => setMessage({ type: '', text: '' }), 2000);
        } catch {
            setMessage({ type: 'error', text: 'Failed to delete product' });
        }
    };

    const openEditProduct = (product: Product) => {
        setEditProduct(product);
        setProductForm({
            name: product.name,
            description: product.description,
            price: String(product.price),
            minOrder: String(product.minOrder),
            unit: product.unit,
            stock: String(product.stock),
            categoryId: product.category.id,
            image: product.image || '',
        });
        setImageFile(null);
        setImagePreview(product.image || '');
        setShowProductModal(true);
    };

    const updateOrderStatus = async (orderId: string, status: string) => {
        try {
            const res = await fetch(`/api/orders/${orderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            if (!res.ok) throw new Error('Failed to update');
            fetchOrders();
            setMessage({ type: 'success', text: `Order marked as ${status.toLowerCase()}` });
            setTimeout(() => setMessage({ type: '', text: '' }), 2000);
        } catch {
            setMessage({ type: 'error', text: 'Failed to update order' });
        }
    };

    if (loading) return (
        <div className="loading" style={{ minHeight: '100vh' }}>
            <div className="spinner"></div>
        </div>
    );

    if (!user) return null;

    const isSeller = user.role === 'SELLER';

    if (isSeller) {
        return (
            <SellerDashboard
                user={user}
                categories={categories}
                onLogout={handleLogout}
            />
        );
    }

    return (
        <div>
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-brand">
                    <span>🏪</span> WholesaleHub
                </div>
                <div className="navbar-nav">
                    <button className={`nav-link ${activeTab === 'products' ? 'active' : ''}`}
                        onClick={() => setActiveTab('products')}>
                        🛍️ Browse
                    </button>
                    <button className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
                        onClick={() => setActiveTab('orders')}>
                        📋 Orders
                    </button>
                    <button className="nav-link" onClick={() => setShowCart(true)}>
                        🛒 Cart {cart.length > 0 && <span className="cart-count">{cart.length}</span>}
                    </button>
                    <div className="nav-user">
                        <span>{user.name}</span>
                        <span className={`role-badge ${isSeller ? 'role-seller' : 'role-buyer'}`}>
                            {user.role}
                        </span>
                    </div>
                    <button className="nav-link" onClick={handleSwitchRole} disabled={switchingRole}>
                        {switchingRole ? 'Switching…' : 'Switch to Seller'}
                    </button>
                    <button className="nav-link" onClick={handleLogout}>Logout</button>
                </div>
            </nav>

            <div className="container fade-in">
                {/* Messages */}
                {message.text && (
                    <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                        {message.text}
                    </div>
                )}

                {/* Products Tab */}
                {activeTab === 'products' && (
                    <div>
                        <div className="flex-between mb-3">
                            <div className="page-header" style={{ marginBottom: 0 }}>
                                <h1 className="page-title">Browse Products</h1>
                                <p className="page-subtitle">Find wholesale products from trusted sellers</p>
                            </div>
                        </div>

                        {/* Search */}
                        <div className="search-bar">
                            <div className="search-input-wrapper">
                                <span className="search-icon">🔍</span>
                                <input type="text" className="search-input" placeholder="Search products..."
                                    value={search} onChange={(e) => setSearch(e.target.value)} />
                            </div>
                        </div>

                        {/* Categories */}
                        <div className="categories-bar">
                            <button className={`category-chip ${selectedCategory === '' ? 'active' : ''}`}
                                onClick={() => setSelectedCategory('')}>All</button>
                            {categories.map(cat => (
                                <button key={cat.id} className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                                    onClick={() => setSelectedCategory(cat.id)}>
                                    {cat.icon} {cat.name}
                                </button>
                            ))}
                        </div>

                        {/* Product Grid */}
                        {products.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">📦</div>
                                <p className="empty-state-text">{isSeller ? 'No products yet. Click "Add Product" to get started!' : 'No products found'}</p>
                            </div>
                        ) : (
                            <div className="product-grid">
                                {products.map(product => (
                                    <div key={product.id} className="product-card">
                                        <div className="product-card-image" style={product.image ? { padding: 0, overflow: 'hidden' } : {}}>
                                            {product.image
                                                ? <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                : (product.category?.icon || '📦')
                                            }
                                        </div>
                                        <div className="product-card-body">
                                            <div className="product-card-category">{product.category?.name}</div>
                                            <div className="product-card-name">{product.name}</div>
                                            <div className="product-card-price">₹{product.price.toLocaleString()}<span style={{ fontSize: '0.8rem', fontWeight: 400 }}>/{product.unit}</span></div>
                                            <div className="product-card-meta">
                                                <span>Min: {product.minOrder} {product.unit}s</span>
                                                <span>Stock: {product.stock}</span>
                                            </div>
                                            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                <button className="btn btn-primary btn-sm w-full" onClick={() => addToCart(product)} disabled={product.stock === 0}>
                                                    {product.stock === 0 ? 'Out of Stock' : '🛒 Add to Cart'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Orders Tab */}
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
                                        {orders.map(order => (
                                            <tr key={order.id}>
                                                <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{order.id.slice(0, 8)}...</td>
                                                <td>{`${order.items.length} item(s)`}</td>
                                                <td style={{ fontWeight: 600 }}>₹{order.total.toLocaleString()}</td>
                                                <td>
                                                    <span className={`status-badge status-${order.status.toLowerCase()}`}>
                                                        {order.status}
                                                    </span>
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

            {/* Cart Sidebar */}
            {showCart && (
                <>
                    <div className="modal-overlay" onClick={() => setShowCart(false)} />
                    <div className="cart-sidebar">
                        <div className="cart-header">
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>🛒 Shopping Cart</h2>
                            <button className="btn btn-secondary btn-sm" onClick={() => setShowCart(false)}>✕</button>
                        </div>
                        <div className="cart-items">
                            {cart.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon">🛒</div>
                                    <p className="empty-state-text">Your cart is empty</p>
                                </div>
                            ) : (
                                cart.map(item => (
                                    <div key={item.product.id} className="cart-item">
                                        <div className="cart-item-info">
                                            <div className="cart-item-name">{item.product.name}</div>
                                            <div className="cart-item-price">₹{item.product.price.toLocaleString()}/{item.product.unit}</div>
                                            <div className="cart-item-qty">
                                                <button onClick={() => updateCartQty(item.product.id, -1)}>−</button>
                                                <span>{item.quantity}</span>
                                                <button onClick={() => updateCartQty(item.product.id, 1)}>+</button>
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                                                ₹{(item.product.price * item.quantity).toLocaleString()}
                                            </div>
                                            <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(item.product.id)}>🗑️</button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {cart.length > 0 && (
                            <div className="cart-footer">
                                <div className="cart-total">
                                    <span>Total</span>
                                    <span style={{ background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                        ₹{cartTotal.toLocaleString()}
                                    </span>
                                </div>
                                <button className="btn btn-primary w-full btn-lg" onClick={placeOrder}>
                                    Place Order
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Seller product management UI is handled by <SellerDashboard /> */}
        </div>
    );
}
