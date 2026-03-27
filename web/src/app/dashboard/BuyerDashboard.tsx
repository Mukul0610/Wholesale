'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS } from '@/lib/constants';
import type { AppUser, Order, StoreDirectoryItem } from '@/lib/types';
import {
    BuyerNavbar,
    BuyerOrdersSection,
    BuyerStoresSection,
    getRedirectPathAfterLogout,
} from './buyerDashboardSections';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

export function BuyerDashboard(props: { initialUser: AppUser }): React.JSX.Element {
    const router = useRouter();

    const [user, setUser] = useState<AppUser>(props.initialUser);
    const [stores, setStores] = useState<StoreDirectoryItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'stores' | 'orders'>('stores');
    const [switchingRole, setSwitchingRole] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchStores = useCallback(async (): Promise<void> => {
        const res = await fetch(API_ENDPOINTS.stores);
        const data = await res.json();
        if (res.ok) setStores(data.stores);
    }, []);

    const fetchOrders = useCallback(async (): Promise<void> => {
        const res = await fetch(API_ENDPOINTS.resources.orders);
        const data = await res.json();
        if (res.ok) setOrders(data.orders);
    }, []);

    useEffect(() => {
        async function init(): Promise<void> {
            await fetchStores();
            await fetchOrders();
            setLoading(false);
        }
        void init();
    }, [fetchOrders, fetchStores]);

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

    const openStore = (slug: string): void => {
        router.push(`/store/${encodeURIComponent(slug)}`);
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
                user={user}
                switchingRole={switchingRole}
                onTabChange={setActiveTab}
                onSwitchRole={() => void handleSwitchRole()}
                onLogout={() => void handleLogout()}
            />

            <div className="container fade-in">
                {message.text && (
                    <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                        {message.text}
                    </div>
                )}

                {activeTab === 'stores' && (
                    <BuyerStoresSection
                        stores={stores}
                        onOpenStore={openStore}
                    />
                )}

                {activeTab === 'orders' && <BuyerOrdersSection orders={orders} />}
            </div>
        </div>
    );
}
