import { useState } from 'react';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import { orderToBillData } from '@/lib/billUtils';
import type { AppUser, Category, Customer, Order, Product, StoreAccessLink } from '@/lib/types';
import { PrintableBillModal } from '@/components/PrintableBillModal';
import { SellerCustomerOnboardingSection } from './SellerCustomerOnboardingSection';
import { SellerSettingsSection, type StoreProfileForm } from './SellerSettingsSection';
import { SellerDashboardShell, SellerOverviewSection } from './sellerDashboardShell';

const SELLER_DASHBOARD_UI = UI_STRINGS.dashboardSeller;
const BILL_UI = UI_STRINGS.bill;

type SellerSection = 'dashboard' | 'products' | 'orders' | 'customers' | 'reports' | 'settings';
type ProductView = 'list' | 'edit';

type ContentProps = {
    user: AppUser;
    section: SellerSection;
    productView: ProductView;
    products: Product[];
    orders: Order[];
    customers: Customer[];
    categories: Category[];
    message: { type: 'error' | 'success' | ''; text: string };
    savingCustomer: boolean;
    editingCustomerId: string | null;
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
    onEditCustomer: (customer: Customer) => void;
    onCancelCustomerEdit: () => void;
    onCustomerPhotoSelected: (files: FileList | null) => void;
    onSetStorePublic: (value: boolean) => void;
    storeProfileForm: StoreProfileForm;
    accessLinks: StoreAccessLink[];
    savingStoreProfile: boolean;
    creatingAccessLink: boolean;
    uploadingShopPicture: boolean;
    onSetStoreProfileForm: (updater: (prev: StoreProfileForm) => StoreProfileForm) => void;
    onShopPictureSelected: (files: FileList | null) => void;
    onSaveStoreProfile: () => void;
    onCreateAccessLink: () => void;
    onRevokeAccessLink: (token: string) => void;
    onNavigate: (route: string) => void;
    onDeleteProduct: (id: string) => void;
    onSaveCustomer: () => void;
    onSaveSettings: () => void;
};

function getViewTitle(section: SellerSection, productView: ProductView): string {
    if (section === 'dashboard') return SELLER_DASHBOARD_UI.header.dashboard;
    if (section === 'products') {
        return productView === 'edit' ? SELLER_DASHBOARD_UI.header.editProduct : SELLER_DASHBOARD_UI.header.products;
    }
    if (section === 'orders') return SELLER_DASHBOARD_UI.header.orders;
    if (section === 'customers') return SELLER_DASHBOARD_UI.header.customers;
    if (section === 'settings') return SELLER_DASHBOARD_UI.header.settings;
    return SELLER_DASHBOARD_UI.header.reports;
}

function getProductPreviewImage(product: Product): string | null {
    if (typeof product.image === 'string' && product.image.trim().length > 0) return product.image;
    if (!Array.isArray(product.images) || product.images.length === 0) return null;
    const first = product.images[0];
    return typeof first === 'string' && first.trim().length > 0 ? first : null;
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
                                <img src={previewImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    return (
        <div>
            <div className="mb-2 bill-no-print">
                <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => props.onNavigate(ROUTES.dashboardBill)}
                >
                    {BILL_UI.createBillButton}
                </button>
            </div>
            <div className="table-wrapper bill-no-print">
                <table>
                    <thead>
                        <tr>
                            <th>{SELLER_DASHBOARD_UI.products.tableOrderId}</th>
                            <th>{SELLER_DASHBOARD_UI.products.tableBuyer}</th>
                            <th>{SELLER_DASHBOARD_UI.products.tableTotal}</th>
                            <th>{BILL_UI.actionsColumn}</th>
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
                                <td>
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => setSelectedOrder(order)}
                                    >
                                        {BILL_UI.printButton}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <PrintableBillModal
                bill={selectedOrder ? orderToBillData(selectedOrder) : null}
                onClose={() => setSelectedOrder(null)}
            />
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
            editingCustomerId={props.editingCustomerId}
            customersCount={props.customers.length}
            customers={props.customers}
            onSetCustomerName={props.onSetCustomerName}
            onSetCustomerPhone={props.onSetCustomerPhone}
            onSetCustomerAddress={props.onSetCustomerAddress}
            onSetCustomerType={props.onSetCustomerType}
            onEditCustomer={props.onEditCustomer}
            onCancelCustomerEdit={props.onCancelCustomerEdit}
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
            uploadingShopPicture={props.uploadingShopPicture}
            onSetStoreProfileForm={props.onSetStoreProfileForm}
            onShopPictureSelected={props.onShopPictureSelected}
            onSaveStoreProfile={props.onSaveStoreProfile}
            onCreateAccessLink={props.onCreateAccessLink}
            onRevokeAccessLink={props.onRevokeAccessLink}
        />
    );
}

function renderSection(props: ContentProps): React.JSX.Element {
    if (props.section === 'dashboard') {
        return (
            <SellerOverviewSection
                productsCount={props.products.length}
                ordersCount={props.orders.length}
                revenueText={formatUiString(UI_STRINGS.dashboardBuyer.cart.priceTotalTemplate, {
                    total: props.orders.reduce((sum, order) => sum + order.total, 0).toLocaleString(),
                })}
                onNavigate={props.onNavigate}
            />
        );
    }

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
        <SellerDashboardShell
            user={props.user}
            section={props.section}
            title={getViewTitle(props.section, props.productView)}
            onNavigate={props.onNavigate}
        >
            {props.message.text && (
                <div className={`alert ${props.message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                    {props.message.text}
                </div>
            )}
            {renderSection(props)}
        </SellerDashboardShell>
    );
}
