import Image from 'next/image';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { AppUser, Category, Order, Product } from '@/lib/types';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

type NavbarProps = {
    activeTab: 'products' | 'orders';
    cartCount: number;
    user: AppUser;
    switchingRole: boolean;
    onTabChange: (tab: 'products' | 'orders') => void;
    onOpenCart: () => void;
    onSwitchRole: () => void;
    onLogout: () => void;
};

export function BuyerNavbar(props: NavbarProps): React.JSX.Element {
    const { activeTab, cartCount, user, switchingRole } = props;

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <span>{BUYER_DASHBOARD_UI.nav.brandIcon}</span> {BUYER_DASHBOARD_UI.nav.brandName}
            </div>
            <div className="navbar-nav">
                <button
                    className={`nav-link ${activeTab === 'products' ? 'active' : ''}`}
                    onClick={() => props.onTabChange('products')}
                >
                    {BUYER_DASHBOARD_UI.nav.browseTab}
                </button>
                <button
                    className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
                    onClick={() => props.onTabChange('orders')}
                >
                    {BUYER_DASHBOARD_UI.nav.ordersTab}
                </button>
                <button className="nav-link" onClick={props.onOpenCart}>
                    {BUYER_DASHBOARD_UI.nav.cartButton} {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                </button>
                <div className="nav-user">
                    <span>{user.name}</span>
                    <span className="role-badge role-buyer">{user.role}</span>
                </div>
                <button className="nav-link" onClick={props.onSwitchRole} disabled={switchingRole}>
                    {switchingRole ? BUYER_DASHBOARD_UI.nav.switchingRole : BUYER_DASHBOARD_UI.nav.switchToSeller}
                </button>
                <button className="nav-link" onClick={props.onLogout}>
                    {BUYER_DASHBOARD_UI.nav.logout}
                </button>
            </div>
        </nav>
    );
}

type ProductsSectionProps = {
    categories: Category[];
    products: Product[];
    search: string;
    selectedCategory: string;
    onSearchChange: (value: string) => void;
    onCategoryChange: (value: string) => void;
    onAddToCart: (product: Product) => void;
};

function getProductPriceLabel(product: Product): string {
    return formatUiString(BUYER_DASHBOARD_UI.products.pricePerUnitTemplate, {
        price: product.price.toLocaleString(),
        unit: product.unit,
    });
}

export function BuyerProductsSection(props: ProductsSectionProps): React.JSX.Element {
    return (
        <div>
            <div className="flex-between mb-3">
                <div className="page-header" style={{ marginBottom: 0 }}>
                    <h1 className="page-title">{BUYER_DASHBOARD_UI.products.title}</h1>
                    <p className="page-subtitle">{BUYER_DASHBOARD_UI.products.subtitle}</p>
                </div>
            </div>

            <div className="search-bar">
                <div className="search-input-wrapper">
                    <span className="search-icon">🔍</span>
                    <input
                        type="text"
                        className="search-input"
                        placeholder={BUYER_DASHBOARD_UI.products.searchPlaceholder}
                        value={props.search}
                        onChange={(e) => props.onSearchChange(e.target.value)}
                    />
                </div>
            </div>

            <div className="categories-bar">
                <button
                    className={`category-chip ${props.selectedCategory === '' ? 'active' : ''}`}
                    onClick={() => props.onCategoryChange('')}
                >
                    {BUYER_DASHBOARD_UI.products.allCategory}
                </button>
                {props.categories.map((cat) => (
                    <button
                        key={cat.id}
                        className={`category-chip ${props.selectedCategory === cat.id ? 'active' : ''}`}
                        onClick={() => props.onCategoryChange(cat.id)}
                    >
                        {cat.icon} {cat.name}
                    </button>
                ))}
            </div>

            {props.products.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📦</div>
                    <p className="empty-state-text">{BUYER_DASHBOARD_UI.products.emptyTitle}</p>
                </div>
            ) : (
                <div className="product-grid">
                    {props.products.map((product) => (
                        <div key={product.id} className="product-card">
                            <div
                                className="product-card-image"
                                style={product.image ? { padding: 0, overflow: 'hidden', position: 'relative' } : {}}
                            >
                                {product.image ? (
                                    <Image
                                        src={product.image}
                                        alt={product.name}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 25vw"
                                        style={{ objectFit: 'cover' }}
                                    />
                                ) : (
                                    product.category?.icon || '📦'
                                )}
                            </div>
                            <div className="product-card-body">
                                <div className="product-card-category">{product.category?.name}</div>
                                <div className="product-card-name">{product.name}</div>
                                {product.priceVisible ? (
                                    <div className="product-card-price">{getProductPriceLabel(product)}</div>
                                ) : (
                                    <div className="text-secondary text-sm" style={{ marginTop: '0.35rem' }}>
                                        {BUYER_DASHBOARD_UI.products.lockedPriceMessage}
                                    </div>
                                )}
                                <div className="product-card-meta">
                                    <span>
                                        {formatUiString(BUYER_DASHBOARD_UI.products.minTemplate, {
                                            count: product.minOrder,
                                            unit: product.unit,
                                        })}
                                    </span>
                                    <span>
                                        {formatUiString(BUYER_DASHBOARD_UI.products.stockTemplate, {
                                            count: product.stock,
                                        })}
                                    </span>
                                </div>
                                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        className="btn btn-primary btn-sm w-full"
                                        onClick={() => props.onAddToCart(product)}
                                        disabled={product.stock === 0 || !product.priceVisible}
                                    >
                                        {product.stock === 0
                                            ? BUYER_DASHBOARD_UI.products.outOfStock
                                            : !product.priceVisible
                                                ? BUYER_DASHBOARD_UI.products.requestAccess
                                                : BUYER_DASHBOARD_UI.products.addToCart}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

type OrdersSectionProps = {
    orders: Order[];
};

export function BuyerOrdersSection(props: OrdersSectionProps): React.JSX.Element {
    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">{BUYER_DASHBOARD_UI.orders.title}</h1>
                <p className="page-subtitle">{BUYER_DASHBOARD_UI.orders.subtitle}</p>
            </div>

            {props.orders.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <p className="empty-state-text">{BUYER_DASHBOARD_UI.orders.emptyTitle}</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>{BUYER_DASHBOARD_UI.orders.tableOrderId}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableItems}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableTotal}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableStatus}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableDate}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {props.orders.map((order) => (
                                <tr key={order.id}>
                                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                        {order.id.slice(0, 8)}...
                                    </td>
                                    <td>
                                        {formatUiString(BUYER_DASHBOARD_UI.orders.itemsCountTemplate, {
                                            count: order.items.length,
                                        })}
                                    </td>
                                    <td style={{ fontWeight: 600 }}>
                                        {formatUiString(BUYER_DASHBOARD_UI.cart.priceTotalTemplate, {
                                            total: order.total.toLocaleString(),
                                        })}
                                    </td>
                                    <td>
                                        <span className={`status-badge status-${order.status.toLowerCase()}`}>
                                            {order.status}
                                        </span>
                                    </td>
                                    <td className="text-secondary text-sm">
                                        {new Date(order.createdAt).toLocaleDateString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export function getRedirectPathAfterLogout(): string {
    return ROUTES.login;
}
