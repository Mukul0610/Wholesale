import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { Category, Customer, Order, Product, StoreAccessLink } from '@/lib/types';
import { SellerCustomerOnboardingSection } from './SellerCustomerOnboardingSection';
import { SellerSettingsSection, type StoreProfileForm } from './SellerSettingsSection';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
type ProductView = 'list' | 'edit';

type ContentProps = {
    section: SellerSection;
    productView: ProductView;
    products: Product[];
    orders: Order[];
    customers: Customer[];
    categories: Category[];
    message: { type: 'error' | 'success' | ''; text: string };
    switchingRole: boolean;
    savingCustomer: boolean;
    savingSettings: boolean;
    storePublic: boolean;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerPhotoUrl: string;
    customerType: 'CASH' | 'BORROWER';
    uploadingCustomerPhoto: boolean;
    onSetCustomerName: (value: string) => void;
    onSetCustomerPhone: (value: string) => void;
    onSetCustomerAddress: (value: string) => void;
    onSetCustomerType: (value: 'CASH' | 'BORROWER') => void;
    onCustomerPhotoSelected: (files: FileList | null) => void;
    onSetStorePublic: (value: boolean) => void;
    storeProfileForm: StoreProfileForm;
    accessLinks: StoreAccessLink[];
    savingStoreProfile: boolean;
    creatingAccessLink: boolean;
    onSetStoreProfileForm: (updater: (prev: StoreProfileForm) => StoreProfileForm) => void;
    onSaveStoreProfile: () => void;
    onCreateAccessLink: () => void;
    onRevokeAccessLink: (token: string) => void;
    onNavigate: (route: string) => void;
    onSwitchRole: () => void;
    onLogout: () => void;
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

function getProductPreviewImage(product: Product): string | null {
    if (typeof product.image === 'string' && product.image.trim().length > 0) {
        return product.image;
    }

    if (Array.isArray(product.images) && product.images.length > 0) {
        const first = product.images[0];
        if (typeof first === 'string' && first.trim().length > 0) {
            return first;
        }
    }

    return null;
}

function ProductListSection(props: ContentProps): React.JSX.Element {
    if (props.products.length === 0) return <p>{SELLER_DASHBOARD_UI.products.emptyList}</p>;

    return (
        <div className="product-grid" style={{ marginTop: '1rem' }}>
            {props.products.map((product) => {
                const previewImage = getProductPreviewImage(product);

                return (
                <div key={product.id} className="product-card">
                    {previewImage ? (
                        <div className="product-card-image" style={{ padding: 0, overflow: 'hidden' }}>
                            <img
                                src={previewImage}
                                alt={product.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        </div>
                    ) : (
                        <div className="product-card-image">{product.category?.icon || '📦'}</div>
                    )}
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
                );
            })}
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
        <SellerCustomerOnboardingSection
            customerName={props.customerName}
            customerPhone={props.customerPhone}
            customerAddress={props.customerAddress}
            customerType={props.customerType}
            customerPhotoUrl={props.customerPhotoUrl}
            uploadingCustomerPhoto={props.uploadingCustomerPhoto}
            savingCustomer={props.savingCustomer}
            customersCount={props.customers.length}
            onSetCustomerName={props.onSetCustomerName}
            onSetCustomerPhone={props.onSetCustomerPhone}
            onSetCustomerAddress={props.onSetCustomerAddress}
            onSetCustomerType={props.onSetCustomerType}
            onCustomerPhotoSelected={props.onCustomerPhotoSelected}
            onSaveCustomer={props.onSaveCustomer}
        />
    );
}

function SettingsSection(props: ContentProps): React.JSX.Element {
    return (
        <SellerSettingsSection
            storePublic={props.storePublic}
            savingSettings={props.savingSettings}
            onSetStorePublic={props.onSetStorePublic}
            onSaveSettings={props.onSaveSettings}
            storeProfileForm={props.storeProfileForm}
            accessLinks={props.accessLinks}
            savingStoreProfile={props.savingStoreProfile}
            creatingAccessLink={props.creatingAccessLink}
            onSetStoreProfileForm={props.onSetStoreProfileForm}
            onSaveStoreProfile={props.onSaveStoreProfile}
            onCreateAccessLink={props.onCreateAccessLink}
            onRevokeAccessLink={props.onRevokeAccessLink}
        />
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
