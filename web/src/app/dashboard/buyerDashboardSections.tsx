import { useState } from 'react';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import { orderToBillData } from '@/lib/billUtils';
import type { Order, StoreDirectoryItem } from '@/lib/types';
import { PrintableBillModal } from '@/components/PrintableBillModal';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;
const BILL_UI = UI_STRINGS.bill;



type StoresSectionProps = {
    stores: StoreDirectoryItem[];
    onOpenStore: (slug: string) => void;
};

function getStoreSubtitle(store: StoreDirectoryItem): string {
    return store.description || BUYER_DASHBOARD_UI.stores.defaultDescription;
}

function getStoreDisplayName(store: StoreDirectoryItem): string {
    return store.displayName || store.sellerName;
}

function getStoreMetaLabel(store: StoreDirectoryItem): string {
    return formatUiString(BUYER_DASHBOARD_UI.stores.productsCountTemplate, {
        count: store.productsCount,
    });
}

export function BuyerStoresSection(props: StoresSectionProps): React.JSX.Element {
    return (
        <div>
            <div className="flex-between mb-3">
                <div className="page-header" style={{ marginBottom: 0 }}>
                    <h1 className="page-title">{BUYER_DASHBOARD_UI.stores.title}</h1>
                    <p className="page-subtitle">{BUYER_DASHBOARD_UI.stores.subtitle}</p>
                </div>
            </div>

            {props.stores.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">🏬</div>
                    <p className="empty-state-text">{BUYER_DASHBOARD_UI.stores.emptyTitle}</p>
                </div>
            ) : (
                <div className="product-grid">
                    {props.stores.map((store) => {
                        const storeTitle = getStoreDisplayName(store);
                        const subtitle = getStoreSubtitle(store);
                        const meta = getStoreMetaLabel(store);

                        return (
                        <div key={store.sellerId} className="product-card">
                            <div className="product-card-image" style={{ padding: 0, overflow: 'hidden' }}>
                                {store.logoUrl ? (
                                    <img
                                        src={store.logoUrl}
                                        alt={storeTitle}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                ) : (
                                    <span>🏬</span>
                                )}
                            </div>
                            <div className="product-card-body">
                                <div className="product-card-name">{storeTitle}</div>
                                <div className="product-card-category">@{store.slug}</div>
                                <p className="text-secondary text-sm" style={{ marginTop: '0.35rem' }}>
                                    {subtitle}
                                </p>
                                <div className="product-card-meta">
                                    <span>{meta}</span>
                                </div>
                                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        className="btn btn-primary btn-sm w-full"
                                        onClick={() => props.onOpenStore(store.slug)}
                                    >
                                        {BUYER_DASHBOARD_UI.stores.openStore}
                                    </button>
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

type OrdersSectionProps = {
    orders: Order[];
};

export function BuyerOrdersSection(props: OrdersSectionProps): React.JSX.Element {
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    return (
        <div>
            <div className="page-header bill-no-print">
                <h1 className="page-title">{BUYER_DASHBOARD_UI.orders.title}</h1>
                <p className="page-subtitle">{BUYER_DASHBOARD_UI.orders.subtitle}</p>
            </div>

            {props.orders.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <p className="empty-state-text">{BUYER_DASHBOARD_UI.orders.emptyTitle}</p>
                </div>
            ) : (
                <div className="table-wrapper bill-no-print">
                    <table>
                        <thead>
                            <tr>
                                <th>{BUYER_DASHBOARD_UI.orders.tableOrderId}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableItems}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableTotal}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableStatus}</th>
                                <th>{BUYER_DASHBOARD_UI.orders.tableDate}</th>
                                <th>{BILL_UI.actionsColumn}</th>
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
            )}

            <PrintableBillModal
                bill={selectedOrder ? orderToBillData(selectedOrder) : null}
                onClose={() => setSelectedOrder(null)}
            />
        </div>
    );
}

export function getRedirectPathAfterLogout(): string {
    return ROUTES.login;
}
