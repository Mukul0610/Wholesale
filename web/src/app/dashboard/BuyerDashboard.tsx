'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS } from '@/lib/constants';
import type { AppUser, Order, StoreDirectoryItem } from '@/lib/types';
import {
    BuyerOrdersSection,
    BuyerStoresSection,
} from './buyerDashboardSections';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

export function BuyerDashboard(props: { initialUser: AppUser }): React.JSX.Element {
    const router = useRouter();
    const searchParams = useSearchParams();
    
    // We do not need switchingRole or user state anymore here since they are handled globally
    const [stores, setStores] = useState<StoreDirectoryItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    
    const activeTab = searchParams.get('tab') === 'orders' ? 'orders' : 'stores';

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

    // Handlers removed as they are now in GlobalNavbar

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
            <div className="container fade-in">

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
