'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { AppUser, CartItem, Category, Order, Product } from '@/lib/types';
import {
    BuyerNavbar,
    BuyerOrdersSection,
    BuyerProductsSection,
    getRedirectPathAfterLogout,
} from './buyerDashboardSections';
import { BuyerCartSidebar } from './buyerCartSidebar';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

export function BuyerDashboard(props: { initialUser: AppUser }): React.JSX.Element {
    const router = useRouter();

    const [user, setUser] = useState<AppUser>(props.initialUser);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showCart, setShowCart] = useState(false);
    const [switchingRole, setSwitchingRole] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchProducts = useCallback(async (): Promise<void> => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (selectedCategory) params.set('category', selectedCategory);
        const res = await fetch(`${API_ENDPOINTS.resources.products}?${params}`);
        const data = await res.json();
        if (res.ok) setProducts(data.products);
    }, [search, selectedCategory]);

    const fetchOrders = useCallback(async (): Promise<void> => {
        const res = await fetch(API_ENDPOINTS.resources.orders);
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    useEffect(() => {
        async function init(): Promise<void> {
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

    const handleLogout = async (): Promise<void> => {
        await fetch(API_ENDPOINTS.auth.logout, { method: 'POST' });
        router.push(getRedirectPathAfterLogout());
    };

    const handleSwitchRole = async (): Promise<void> => {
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

    const addToCart = (product: Product): void => {
        setCart((prev) => {
            const existing = prev.find((item) => item.product.id === product.id);
            if (existing) {
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + product.minOrder }
                        : item,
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

    const updateCartQty = (productId: string, delta: number): void => {
        setCart((prev) =>
            prev.map((item) => {
                if (item.product.id === productId) {
                    const newQty = item.quantity + delta;
                    if (newQty < item.product.minOrder) return item;
                    return { ...item, quantity: newQty };
                }
                return item;
            }),
        );
    };

    const removeFromCart = (productId: string): void => {
        setCart((prev) => prev.filter((item) => item.product.id !== productId));
    };

    const cartHasLockedPrice = cart.some((item) => !item.product.priceVisible);
    const cartTotal = cartHasLockedPrice ? 0 : cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    const placeOrder = async (): Promise<void> => {
        try {
            const res = await fetch(API_ENDPOINTS.resources.orders, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
                }),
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

    return (
        <div>
            <BuyerNavbar
                activeTab={activeTab}
                cartCount={cart.length}
                user={user}
                switchingRole={switchingRole}
                onTabChange={setActiveTab}
                onOpenCart={() => setShowCart(true)}
                onSwitchRole={() => void handleSwitchRole()}
                onLogout={() => void handleLogout()}
            />

            <div className="container fade-in">
                {message.text && (
                    <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                        {message.text}
                    </div>
                )}

                {activeTab === 'products' && (
                    <BuyerProductsSection
                        categories={categories}
                        products={products}
                        search={search}
                        selectedCategory={selectedCategory}
                        onSearchChange={setSearch}
                        onCategoryChange={setSelectedCategory}
                        onAddToCart={addToCart}
                    />
                )}

                {activeTab === 'orders' && <BuyerOrdersSection orders={orders} />}
            </div>

            {showCart && (
                <BuyerCartSidebar
                    cart={cart}
                    cartHasLockedPrice={cartHasLockedPrice}
                    cartTotal={cartTotal}
                    onClose={() => setShowCart(false)}
                    onChangeQty={updateCartQty}
                    onRemove={removeFromCart}
                    onPlaceOrder={() => void placeOrder()}
                />
            )}
        </div>
    );
}
