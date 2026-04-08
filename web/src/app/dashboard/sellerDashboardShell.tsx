import { ROUTES, UI_STRINGS } from '@/lib/constants';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';

type SellerDashboardShellProps = {
    section: SellerSection;
    switchingRole: boolean;
    title: string;
    onNavigate: (route: string) => void;
    onSwitchRole: () => void;
    onLogout: () => void;
    children: React.ReactNode;
};

type SellerOverviewSectionProps = {
    productsCount: number;
    ordersCount: number;
    revenueText: string;
    onNavigate: (route: string) => void;
};

function SidebarNav(props: {
    section: SellerSection;
    onNavigate: (route: string) => void;
    onLogout: () => void;
}): React.JSX.Element {
    const items: Array<{ key: SellerSection; label: string; route: string }> = [
        { key: 'dashboard', label: SELLER_DASHBOARD_UI.nav.dashboard, route: ROUTES.dashboard },
        { key: 'products', label: SELLER_DASHBOARD_UI.nav.products, route: ROUTES.dashboardProducts },
        { key: 'orders', label: SELLER_DASHBOARD_UI.nav.orders, route: ROUTES.dashboardOrders },
        { key: 'customers', label: SELLER_DASHBOARD_UI.nav.customers, route: ROUTES.dashboardCustomers },
        { key: 'reports', label: SELLER_DASHBOARD_UI.nav.reports, route: ROUTES.dashboardReports },
        { key: 'settings', label: SELLER_DASHBOARD_UI.nav.settings, route: ROUTES.dashboardSettings },
    ];

    return (
        <aside className="admin-sidebar">
            <div className="admin-brand">
                <span className="admin-brand-dot">{SELLER_DASHBOARD_UI.nav.brandTitle.slice(0, 1)}</span>
                <div>
                    <h2 className="admin-brand-title">{SELLER_DASHBOARD_UI.nav.brandTitle}</h2>
                    <p className="admin-brand-sub">{SELLER_DASHBOARD_UI.nav.brandSubtitle}</p>
                </div>
            </div>

            <nav className="admin-nav" aria-label={SELLER_DASHBOARD_UI.header.dashboard}>
                {items.map((item) => (
                    <button
                        key={item.key}
                        className={`admin-nav-item ${props.section === item.key ? 'active' : ''}`}
                        onClick={() => props.onNavigate(item.route)}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            <div className="admin-sidebar-footer">
                <button className="btn btn-danger" onClick={props.onLogout}>
                    {SELLER_DASHBOARD_UI.nav.logout}
                </button>
            </div>
        </aside>
    );
}

function TopBar(props: {
    section: SellerSection;
    switchingRole: boolean;
    onSwitchRole: () => void;
    onNavigate: (route: string) => void;
}): React.JSX.Element {
    return (
        <div className="admin-topbar">
            <input className="form-input seller-search" placeholder={UI_STRINGS.dashboardBuyer.products.searchPlaceholder} />
            <div className="admin-topbar-actions">
                <button className="btn btn-secondary" onClick={props.onSwitchRole} disabled={props.switchingRole}>
                    {props.switchingRole ? SELLER_DASHBOARD_UI.nav.switching : SELLER_DASHBOARD_UI.nav.switchToBuyer}
                </button>
                {props.section !== 'products' ? (
                    <button className="btn btn-primary" onClick={() => props.onNavigate(ROUTES.dashboardProductsNew)}>
                        {SELLER_DASHBOARD_UI.products.addProduct}
                    </button>
                ) : null}
            </div>
        </div>
    );
}

export function SellerOverviewSection(props: SellerOverviewSectionProps): React.JSX.Element {
    const bars = [32, 48, 43, 62, 52, 38, 57];

    return (
        <div className="admin-col">
            <header className="seller-view-header">
                <h1 className="page-title">{SELLER_DASHBOARD_UI.header.dashboard}</h1>
                <p className="page-subtitle">{UI_STRINGS.dashboardBuyer.products.subtitle}</p>
            </header>

            <section className="stats-grid">
                <article className="stat-card"><div className="stat-label">{SELLER_DASHBOARD_UI.products.totalProducts}</div><div className="stat-value">{props.productsCount}</div></article>
                <article className="stat-card"><div className="stat-label">{SELLER_DASHBOARD_UI.products.totalOrders}</div><div className="stat-value">{props.ordersCount}</div></article>
                <article className="stat-card"><div className="stat-label">{SELLER_DASHBOARD_UI.products.revenue}</div><div className="stat-value">{props.revenueText}</div></article>
            </section>

            <section className="admin-editor-grid">
                <article className="admin-card">
                    <div className="card-header">
                        <h2 className="card-title">{SELLER_DASHBOARD_UI.nav.reports}</h2>
                        <div className="chip-row"><span className="chip">{SELLER_DASHBOARD_UI.settings.publicMode}</span><span className="chip">{SELLER_DASHBOARD_UI.settings.privateMode}</span></div>
                    </div>
                    <div className="seller-bar-chart" aria-label={SELLER_DASHBOARD_UI.nav.reports}>
                        {bars.map((height, index) => (
                            <div key={`${height}-${index}`} className={`seller-bar ${index === 3 ? 'active' : ''}`} style={{ height: `${height}%` }}></div>
                        ))}
                    </div>
                </article>

                <article className="admin-card">
                    <h2 className="card-title">{SELLER_DASHBOARD_UI.nav.customers}</h2>
                    <div className="seller-action-list">
                        <button
                            className="seller-action-item"
                            onClick={() => props.onNavigate(ROUTES.dashboardProducts)}
                        >
                            {SELLER_DASHBOARD_UI.products.addProduct}
                        </button>
                        <button
                            className="seller-action-item"
                            onClick={() => props.onNavigate(ROUTES.dashboardCustomers)}
                        >
                            {SELLER_DASHBOARD_UI.customers.newClientProfileTitle}
                        </button>
                        <button
                            className="seller-action-item"
                            onClick={() => props.onNavigate(ROUTES.dashboardSettings)}
                        >
                            {SELLER_DASHBOARD_UI.settings.storeSettings}
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={() => props.onNavigate(ROUTES.dashboardReports)}
                        >
                            {SELLER_DASHBOARD_UI.nav.reports}
                        </button>
                    </div>
                </article>
            </section>
        </div>
    );
}

export function SellerDashboardShell(props: SellerDashboardShellProps): React.JSX.Element {
    return (
        <div className="admin-layout">
            <SidebarNav
                section={props.section}
                onNavigate={props.onNavigate}
                onLogout={props.onLogout}
            />
            <main className="admin-main">
                <TopBar
                    section={props.section}
                    switchingRole={props.switchingRole}
                    onSwitchRole={props.onSwitchRole}
                    onNavigate={props.onNavigate}
                />
                <div className="admin-content">
                    {props.section !== 'dashboard' ? (
                        <header className="seller-view-header">
                            <h1 className="page-title">{props.title}</h1>
                        </header>
                    ) : null}
                    {props.children}
                </div>
            </main>
        </div>
    );
}
