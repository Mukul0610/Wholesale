'use client';

import { useEffect, useState } from 'react';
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
    icon?: string | null;
    _count?: { products: number };
}

export function SellerApp(props: { initialUser?: User }) {
    const router = useRouter();

    const [user, setUser] = useState<User | null>(props.initialUser ?? null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(!props.initialUser);

    useEffect(() => {
        async function loadMe() {
            if (user) return;
            const res = await fetch('/api/auth/me');
            const data = await res.json();
            if (!res.ok || !data.user) {
                router.push('/login');
                return;
            }
            setUser(data.user);
        }
        loadMe();
    }, [router, user]);

    useEffect(() => {
        async function loadCategories() {
            if (!user) return;
            if (user.role !== 'SELLER') {
                router.replace('/dashboard');
                return;
            }

            const res = await fetch('/api/categories');
            const data = await res.json();
            if (res.ok) setCategories(data.categories);
            setLoading(false);
        }
        loadCategories();
    }, [router, user]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    if (loading) {
        return (
            <div className="loading" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (!user || user.role !== 'SELLER') return null;

    return <SellerDashboard user={user} categories={categories} onLogout={handleLogout} />;
}
