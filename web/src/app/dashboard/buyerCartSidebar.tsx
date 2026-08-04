import { UI_STRINGS, formatUiString } from '@/lib/constants';
import type { CartItem } from '@/lib/types';

const BUYER_DASHBOARD_UI = UI_STRINGS.dashboardBuyer;

type CartSidebarProps = {
    cart: CartItem[];
    cartTotal: number;
    onClose: () => void;
    onChangeQty: (productId: string, delta: number) => void;
    onRemove: (productId: string) => void;
    onPlaceOrder: () => void;
};

export function BuyerCartSidebar(props: CartSidebarProps): React.JSX.Element {
    return (
        <>
            <div className="modal-overlay" onClick={props.onClose} />
            <div className="cart-sidebar">
                <div className="cart-header">
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{BUYER_DASHBOARD_UI.cart.title}</h2>
                    <button className="btn btn-secondary btn-sm" onClick={props.onClose}>
                        {BUYER_DASHBOARD_UI.cart.closeButton}
                    </button>
                </div>
                <div className="cart-items">
                    {props.cart.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🛒</div>
                            <p className="empty-state-text">{BUYER_DASHBOARD_UI.cart.emptyTitle}</p>
                        </div>
                    ) : (
                        props.cart.map((item) => (
                            <div key={item.product.id} className="cart-item">
                                <div className="cart-item-info">
                                    <div className="cart-item-name">{item.product.name}</div>
                                    <div className="cart-item-price">
                                        {formatUiString(BUYER_DASHBOARD_UI.products.pricePerUnitTemplate, {
                                            price: item.product.price.toLocaleString(),
                                            unit: item.product.unit,
                                        })}
                                    </div>
                                    <div className="cart-item-qty">
                                        <button onClick={() => props.onChangeQty(item.product.id, -1)}>
                                            {BUYER_DASHBOARD_UI.cart.decrement}
                                        </button>
                                        <span>{item.quantity}</span>
                                        <button onClick={() => props.onChangeQty(item.product.id, 1)}>
                                            {BUYER_DASHBOARD_UI.cart.increment}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                                        {formatUiString(BUYER_DASHBOARD_UI.cart.priceTotalTemplate, {
                                            total: (item.product.price * item.quantity).toLocaleString(),
                                        })}
                                    </div>
                                    <button className="btn btn-danger btn-sm" onClick={() => props.onRemove(item.product.id)}>
                                        {BUYER_DASHBOARD_UI.cart.removeIcon}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                {props.cart.length > 0 && (
                    <div className="cart-footer">
                        <div className="cart-total">
                            <span>{BUYER_DASHBOARD_UI.cart.totalLabel}</span>
                            <span
                                style={{
                                    background: 'var(--accent-gradient)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                }}
                            >
                                {formatUiString(BUYER_DASHBOARD_UI.cart.priceTotalTemplate, {
                                    total: props.cartTotal.toLocaleString(),
                                })}
                            </span>
                        </div>
                        <button
                            className="btn btn-primary w-full btn-lg"
                            onClick={props.onPlaceOrder}
                        >
                            {BUYER_DASHBOARD_UI.cart.placeOrder}
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
