'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SellerApp } from './SellerApp';
import { BuyerDashboard } from './BuyerDashboard';
import { API_ENDPOINTS, ROLES, ROUTES } from '@/lib/constants';
import type { AppUser } from '@/lib/types';

export default function DashboardPage(): React.JSX.Element | null {
    const router = useRouter();
    const [user, setUser] = useState<AppUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function init(): Promise<void> {
            const res = await fetch(API_ENDPOINTS.auth.me);
            const data = await res.json();
            if (!res.ok || !data.user) {
                router.push(ROUTES.login);
                return;
            }
            setUser(data.user);
            setLoading(false);
        }
        init();
    }, [router]);

    if (loading) return (
        <div className="loading" style={{ minHeight: '100vh' }}>
            <div className="spinner"></div>
        </div>
    );

    if (!user) return null;

    if (user.role === ROLES.SELLER) {
        return <SellerApp initialUser={user} />;
    }

    return <BuyerDashboard initialUser={user} />;
}
