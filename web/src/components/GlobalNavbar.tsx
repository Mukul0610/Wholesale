/* eslint-disable complexity */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS } from '@/lib/constants';
import type { JWTPayload } from '@/lib/types';
import { getRedirectPathAfterLogout } from '@/app/dashboard/buyerDashboardSections';
import { ThemeToggle } from './ThemeToggle';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;
const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

export function GlobalNavbar({ user }: { user: JWTPayload | null }): React.JSX.Element {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const currentTab = searchParams.get('tab') || 'stores';
    
    const [switchingRole, setSwitchingRole] = useState(false);

    const handleSwitchRole = async (): Promise<void> => {
        if (!user) return;
        try {
            setSwitchingRole(true);
            const res = await fetch(API_ENDPOINTS.auth.switchRole, { method: 'POST' });
            if (!res.ok) throw new Error('Failed to switch role');
            window.location.href = ROUTES.dashboard;
        } catch (err: unknown) {
            console.error('Switch role failed:', err);
        } finally {
            setSwitchingRole(false);
        }
    };

    const handleLogout = async (): Promise<void> => {
        await fetch(API_ENDPOINTS.auth.logout, { method: 'POST' });
        window.location.href = getRedirectPathAfterLogout();
    };

    const isBuyer = user?.role === 'BUYER';
    const isSeller = user?.role === 'SELLER';
    
    // Determine active state for links
    const isActive = (path: string, tabMatch?: string): boolean => {
        if (pathname !== path) return false;
        if (tabMatch && currentTab !== tabMatch) return false;
        return true;
    };

    return (
        <nav className="global-navbar">
            <Link href={ROUTES.dashboard} className="global-navbar-brand">
                <span className="global-navbar-icon">{BUYER_DASHBOARD_UI.nav.brandIcon}</span> 
                <span className="global-navbar-text">{BUYER_DASHBOARD_UI.nav.brandName}</span>
            </Link>
            
            <div className="global-navbar-nav">
                {isBuyer && (
                    <>
                        <Link
                            href={`${ROUTES.dashboard}?tab=stores`}
                            className={`global-nav-link ${
                                isActive(ROUTES.dashboard, 'stores') ? 'active' : ''
                            }`}
                        >
                            {BUYER_DASHBOARD_UI.nav.storesTab}
                        </Link>
                        <Link
                            href={`${ROUTES.dashboard}?tab=orders`}
                            className={`global-nav-link ${
                                isActive(ROUTES.dashboard, 'orders') ? 'active' : ''
                            }`}
                        >
                            {BUYER_DASHBOARD_UI.nav.ordersTab}
                        </Link>
                    </>
                )}
                
                {isSeller && (
                    <>
                        {/* Seller quick navigation links */}
                        <Link
                            href={ROUTES.dashboard}
                            className={`global-nav-link ${pathname === ROUTES.dashboard ? 'active' : ''}`}
                        >
                            {SELLER_DASHBOARD_UI.header.dashboard}
                        </Link>
                        <Link
                            href={ROUTES.dashboardProducts}
                            className={`global-nav-link ${
                                pathname.startsWith(ROUTES.dashboardProducts) ? 'active' : ''
                            }`}
                        >
                            {SELLER_DASHBOARD_UI.nav.products}
                        </Link>
                    </>
                )}

                {user ? (
                    <div className="global-nav-actions">
                        <ThemeToggle />
                        <div className="global-nav-user">
                            <span className="user-name">{user.name}</span>
                            <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                        </div>
                        
                        <button 
                            className="global-nav-switch" 
                            onClick={() => void handleSwitchRole()} 
                            disabled={switchingRole}
                        >
                            <span className="switch-icon">🔄</span>
                            {switchingRole 
                                ? (isBuyer 
                                    ? BUYER_DASHBOARD_UI.nav.switchingRole 
                                    : SELLER_DASHBOARD_UI.nav.switching) 
                                : (isBuyer 
                                    ? BUYER_DASHBOARD_UI.nav.switchToSeller 
                                    : SELLER_DASHBOARD_UI.nav.switchToBuyer)}
                        </button>
                        
                        <button 
                            className="global-nav-logout" 
                            onClick={() => void handleLogout()} 
                            aria-label={BUYER_DASHBOARD_UI.nav.logout}
                        >
                            <span className="logout-icon">🚪</span>
                        </button>
                    </div>
                ) : (
                    <div className="global-nav-actions">
                        <ThemeToggle />
                        <Link href={ROUTES.login} className="btn btn-secondary btn-sm">
                            {UI_STRINGS.auth.login.submit}
                        </Link>
                        <Link href={ROUTES.register} className="btn btn-primary btn-sm">
                            {UI_STRINGS.auth.register.submit}
                        </Link>
                    </div>
                )}
            </div>
        </nav>
    );
}
