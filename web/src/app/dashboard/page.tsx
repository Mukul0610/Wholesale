'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SellerApp } from './SellerApp';
import { BuyerDashboard } from './BuyerDashboard';

interface User {
    userId: string;
    email: string;
    name: string;
    role: string;
}

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function init() {
            const res = await fetch('/api/auth/me');
            const data = await res.json();
            if (!res.ok || !data.user) {
                router.push('/login');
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

    if (user.role === 'SELLER') {
        return <SellerApp initialUser={user} />;
    }

    return <BuyerDashboard initialUser={user} />;
}
