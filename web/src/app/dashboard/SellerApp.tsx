'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SellerDashboard } from './SellerDashboard';
import { API_ENDPOINTS, ROLES, ROUTES } from '@/lib/constants';
import type { AppUser, Category } from '@/lib/types';

export function SellerApp(props: { initialUser?: AppUser }): React.JSX.Element | null {
    const router = useRouter();

    const [user, setUser] = useState<AppUser | null>(props.initialUser ?? null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(!props.initialUser);

    useEffect(() => {
        async function loadMe(): Promise<void> {
            if (user) return;
            const res = await fetch(API_ENDPOINTS.auth.me);
            const data = await res.json();
            if (!res.ok || !data.user) {
                router.push(ROUTES.login);
                return;
            }
            setUser(data.user);
        }
        loadMe();
    }, [router, user]);

    useEffect(() => {
        async function loadCategories(): Promise<void> {
            if (!user) return;
            if (user.role !== ROLES.SELLER) {
                router.replace(ROUTES.dashboard);
                return;
            }

            const res = await fetch(API_ENDPOINTS.resources.categories);
            const data = await res.json();
            if (res.ok) setCategories(data.categories);
            setLoading(false);
        }
        loadCategories();
    }, [router, user]);

    const handleLogout = async (): Promise<void> => {
        await fetch(API_ENDPOINTS.auth.logout, { method: 'POST' });
        router.push(ROUTES.login);
    };

    if (loading) {
        return (
            <div className="loading" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (user?.role !== ROLES.SELLER) return null;

    return <SellerDashboard user={user} categories={categories} onLogout={handleLogout} />;
}
