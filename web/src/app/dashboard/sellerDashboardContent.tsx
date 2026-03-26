import { CUSTOMER_TYPES, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { Category, Customer, Order, Product } from '@/lib/types';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
type ProductView = 'list' | 'edit';

type ProductForm = {
    name: string;
    price: string;
    categoryId: string;
};

type ContentProps = {
    section: SellerSection;
    productView: ProductView;
    products: Product[];
    orders: Order[];
    customers: Customer[];
    categories: Category[];
    message: { type: 'error' | 'success' | ''; text: string };
    switchingRole: boolean;
    savingProduct: boolean;
    savingCustomer: boolean;
    savingSettings: boolean;
    storePublic: boolean;
    productForm: ProductForm;
    onSetProductForm: (updater: (prev: ProductForm) => ProductForm) => void;
    customerName: string;
    onSetCustomerName: (value: string) => void;
    onSetCustomerType: (value: 'CASH' | 'BORROWER') => void;
    onSetStorePublic: (value: boolean) => void;
    onNavigate: (route: string) => void;
    onSwitchRole: () => void;
    onLogout: () => void;
    onSaveProduct: () => void;
    onDeleteProduct: (id: string) => void;
    onSaveCustomer: () => void;
    onSaveSettings: () => void;
};

function NavBar(props: ContentProps): React.JSX.Element {
    return (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboard)}>{SELLER_DASHBOARD_UI.nav.dashboard}</button>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardProducts)}>{SELLER_DASHBOARD_UI.nav.products}</button>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardOrders)}>{SELLER_DASHBOARD_UI.nav.orders}</button>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardCustomers)}>{SELLER_DASHBOARD_UI.nav.customers}</button>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardReports)}>{SELLER_DASHBOARD_UI.nav.reports}</button>
            <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardSettings)}>{SELLER_DASHBOARD_UI.nav.settings}</button>
            <button className="btn btn-secondary" onClick={props.onSwitchRole} disabled={props.switchingRole}>{props.switchingRole ? SELLER_DASHBOARD_UI.nav.switching : SELLER_DASHBOARD_UI.nav.switchToBuyer}</button>
            <button className="btn btn-danger" onClick={props.onLogout}>{SELLER_DASHBOARD_UI.nav.logout}</button>
        </div>
    );
}

function DashboardSection(props: ContentProps): React.JSX.Element {
    return (
        <div className="stats-grid">
            <div className="stat-card"><div className="stat-value">{props.products.length}</div><div className="stat-label">{SELLER_DASHBOARD_UI.products.totalProducts}</div></div>
            <div className="stat-card"><div className="stat-value">{props.orders.length}</div><div className="stat-label">{SELLER_DASHBOARD_UI.products.totalOrders}</div></div>
            <div className="stat-card">
                <div className="stat-value">
                    {formatUiString(UI_STRINGS.dashboardBuyer.cart.priceTotalTemplate, {
                        total: props.orders.reduce((sum, order) => sum + order.total, 0).toLocaleString(),
                    })}
                </div>
                <div className="stat-label">{SELLER_DASHBOARD_UI.products.revenue}</div>
            </div>
        </div>
    );
}

function ProductListSection(props: ContentProps): React.JSX.Element {
    if (props.products.length === 0) return <p>{SELLER_DASHBOARD_UI.products.emptyList}</p>;

    return (
        <div className="product-grid" style={{ marginTop: '1rem' }}>
            {props.products.map((product) => (
                <div key={product.id} className="product-card">
                    <div className="product-card-body">
                        <div className="product-card-name">{product.name}</div>
                        <div className="product-card-price">
                            {formatUiString(UI_STRINGS.dashboardBuyer.products.pricePerUnitTemplate, {
                                price: product.price.toLocaleString(),
                                unit: product.unit,
                            })}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => props.onNavigate(`${ROUTES.dashboardProducts}/${product.id}`)}>{SELLER_DASHBOARD_UI.products.edit}</button>
                            <button className="btn btn-danger btn-sm" onClick={() => props.onDeleteProduct(product.id)}>{SELLER_DASHBOARD_UI.products.deleteIcon}</button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function ProductEditSection(props: ContentProps): React.JSX.Element {
    return (
        <div className="card" style={{ padding: '1rem' }}>
            <h2>{SELLER_DASHBOARD_UI.products.basicInfoTitle}</h2>
            <div className="form-group">
                <label className="form-label">{SELLER_DASHBOARD_UI.products.productNameLabel}</label>
                <input
                    className="form-input"
                    placeholder={SELLER_DASHBOARD_UI.products.productNamePlaceholder}
                    value={props.productForm.name}
                    onChange={(e) => props.onSetProductForm((prev) => ({ ...prev, name: e.target.value }))}
                />
            </div>
            <div className="form-group">
                <label className="form-label">{SELLER_DASHBOARD_UI.products.basePriceLabel}</label>
                <input
                    className="form-input"
                    placeholder={SELLER_DASHBOARD_UI.products.basePricePlaceholder}
                    value={props.productForm.price}
                    onChange={(e) => props.onSetProductForm((prev) => ({ ...prev, price: e.target.value }))}
                />
            </div>
            <div className="form-group">
                <label className="form-label">{SELLER_DASHBOARD_UI.products.categoryLabel}</label>
                <select
                    className="form-select"
                    value={props.productForm.categoryId}
                    onChange={(e) => props.onSetProductForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                >
                    <option value="">{SELLER_DASHBOARD_UI.products.selectCategory}</option>
                    {props.categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={() => props.onNavigate(ROUTES.dashboardProducts)}>{SELLER_DASHBOARD_UI.products.discard}</button>
                <button className="btn btn-primary" onClick={props.onSaveProduct} disabled={props.savingProduct}>
                    {props.savingProduct
                        ? SELLER_DASHBOARD_UI.products.uploading
                        : SELLER_DASHBOARD_UI.products.saveAndPublish}
                </button>
            </div>
        </div>
    );
}

function OrdersSection(props: ContentProps): React.JSX.Element {
    return (
        <div className="table-wrapper">
            <table>
                <thead>
                    <tr>
                        <th>{SELLER_DASHBOARD_UI.products.tableOrderId}</th>
                        <th>{SELLER_DASHBOARD_UI.products.tableBuyer}</th>
                        <th>{SELLER_DASHBOARD_UI.products.tableTotal}</th>
                    </tr>
                </thead>
                <tbody>
                    {props.orders.map((order) => (
                        <tr key={order.id}>
                            <td>{order.id.slice(0, 8)}...</td>
                            <td>{order.buyer?.name}</td>
                            <td>
                                {formatUiString(UI_STRINGS.dashboardBuyer.cart.priceTotalTemplate, {
                                    total: order.total.toLocaleString(),
                                })}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function CustomersSection(props: ContentProps): React.JSX.Element {
    return (
        <div className="card" style={{ padding: '1rem' }}>
            <h2>{SELLER_DASHBOARD_UI.customers.addNewTitle}</h2>
            <div className="form-group">
                <label className="form-label">{SELLER_DASHBOARD_UI.customers.customerTypeLabel}</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" onClick={() => props.onSetCustomerType(CUSTOMER_TYPES.CASH)}>{SELLER_DASHBOARD_UI.customers.cash}</button>
                    <button className="btn btn-secondary" onClick={() => props.onSetCustomerType(CUSTOMER_TYPES.BORROWER)}>{SELLER_DASHBOARD_UI.customers.borrower}</button>
                </div>
            </div>
            <div className="form-group">
                <label className="form-label">{SELLER_DASHBOARD_UI.customers.customerNameLabel}</label>
                <input className="form-input" placeholder={SELLER_DASHBOARD_UI.customers.namePlaceholder} value={props.customerName} onChange={(e) => props.onSetCustomerName(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={props.onSaveCustomer} disabled={props.savingCustomer}>{props.savingCustomer ? SELLER_DASHBOARD_UI.settings.saving : SELLER_DASHBOARD_UI.customers.saveCustomer}</button>
            <div style={{ marginTop: '1rem' }}>{props.customers.length === 0 ? SELLER_DASHBOARD_UI.customers.emptyList : formatUiString(SELLER_DASHBOARD_UI.customers.totalTemplate, { count: props.customers.length })}</div>
        </div>
    );
}

function SettingsSection(props: ContentProps): React.JSX.Element {
    return (
        <div className="card" style={{ padding: '1rem' }}>
            <h2>{SELLER_DASHBOARD_UI.settings.storeSettings}</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={() => props.onSetStorePublic(false)}>{SELLER_DASHBOARD_UI.settings.privateMode}</button>
                <button className="btn btn-secondary" onClick={() => props.onSetStorePublic(true)}>{SELLER_DASHBOARD_UI.settings.publicMode}</button>
            </div>
            <button
                className="btn btn-primary"
                style={{ marginTop: '0.75rem' }}
                onClick={props.onSaveSettings}
                disabled={props.savingSettings}
            >
                {props.savingSettings
                    ? SELLER_DASHBOARD_UI.settings.saving
                    : SELLER_DASHBOARD_UI.settings.saveSettings}
            </button>
        </div>
    );
}

function renderSection(props: ContentProps): React.JSX.Element {
    if (props.section === 'dashboard') return <DashboardSection {...props} />;

    if (props.section === 'products' && props.productView === 'list') {
        return (
            <div>
                <button className="btn btn-primary" onClick={() => props.onNavigate(ROUTES.dashboardProductsNew)}>{SELLER_DASHBOARD_UI.products.addProduct}</button>
                <ProductListSection {...props} />
            </div>
        );
    }

    if (props.section === 'products' && props.productView === 'edit') {
        return <ProductEditSection {...props} />;
    }

    if (props.section === 'orders') return <OrdersSection {...props} />;
    if (props.section === 'customers') return <CustomersSection {...props} />;
    if (props.section === 'settings') return <SettingsSection {...props} />;
    return <p>{SELLER_DASHBOARD_UI.reports.notImplemented}</p>;
}

export function SellerDashboardContent(props: ContentProps): React.JSX.Element {
    return (
        <>
            <div className="flex-between mb-3">
                <h1 className="page-title">{props.section}</h1>
                <NavBar {...props} />
            </div>

            {props.message.text && (
                <div className={`alert ${props.message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                    {props.message.text}
                </div>
            )}

            {renderSection(props)}
        </>
    );
}
