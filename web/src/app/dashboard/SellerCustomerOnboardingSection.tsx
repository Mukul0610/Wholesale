import { UI_STRINGS, formatUiString } from '@/lib/constants';
import type { Customer } from '@/lib/types';

const UI = UI_STRINGS.dashboardSeller.customers;

type SellerCustomerOnboardingSectionProps = {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerType: 'CASH' | 'BORROWER';
    customerPhotoUrl: string;
    uploadingCustomerPhoto: boolean;
    savingCustomer: boolean;
    editingCustomerId: string | null;
    customersCount: number;
    customers: Customer[];
    onSetCustomerName: (value: string) => void;
    onSetCustomerPhone: (value: string) => void;
    onSetCustomerAddress: (value: string) => void;
    onSetCustomerType: (value: 'CASH' | 'BORROWER') => void;
    onEditCustomer: (customer: Customer) => void;
    onCancelCustomerEdit: () => void;
    onCustomerPhotoSelected: (files: FileList | null) => void;
    onSaveCustomer: () => void;
};

function CustomerFormCard(props: SellerCustomerOnboardingSectionProps): React.JSX.Element {
    return (
        <div className="card" style={{ padding: '1rem' }}>
            <h2>{props.editingCustomerId ? UI.editClientProfileTitle : UI.newClientProfileTitle}</h2>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                <div style={{ flex: '0 0 160px' }}>
                    <label className="image-upload" style={{ width: '100%', height: 140, cursor: 'pointer' }}>
                        {props.customerPhotoUrl ? (
                            <img
                                src={props.customerPhotoUrl}
                                alt={UI.customerPhotoAlt}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
                            />
                        ) : (
                            <div className="image-upload-inner" style={{ height: '100%' }}>
                                <div className="image-upload-icon">📷</div>
                                <div>{props.uploadingCustomerPhoto ? UI.uploadingPhoto : UI.uploadPhoto}</div>
                            </div>
                        )}
                        <input
                            data-testid="customer-photo-input"
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => props.onCustomerPhotoSelected(e.target.files)}
                        />
                    </label>
                </div>

                <div style={{ flex: '1 1 280px' }}>
                    <div className="form-group">
                        <label className="form-label">{UI.customerNameLabel}</label>
                        <input
                            className="form-input"
                            placeholder={UI.namePlaceholder}
                            value={props.customerName}
                            onChange={(e) => props.onSetCustomerName(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{UI.phoneLabel}</label>
                        <input
                            className="form-input"
                            placeholder={UI.phonePlaceholder}
                            value={props.customerPhone}
                            maxLength={10}
                            inputMode="numeric"
                            onChange={(e) => props.onSetCustomerPhone(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="form-group" style={{ marginTop: '0.5rem' }}>
                <label className="form-label">{UI.fullAddressLabel}</label>
                <textarea
                    className="form-input"
                    rows={3}
                    placeholder={UI.addressPlaceholder}
                    value={props.customerAddress}
                    onChange={(e) => props.onSetCustomerAddress(e.target.value)}
                />
            </div>
        </div>
    );
}

function CustomerActionsCard(props: SellerCustomerOnboardingSectionProps): React.JSX.Element {
    const primaryLabel = props.savingCustomer
        ? (props.editingCustomerId ? UI.updatingCustomer : UI.savingCustomer)
        : (props.editingCustomerId ? UI.updateCustomer : UI.saveCustomer);

    return (
        <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
            <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                <label className="form-label">{UI.customerTypeLabel}</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        className="btn btn-secondary"
                        style={props.customerType === 'CASH' ? { borderColor: 'var(--accent)' } : {}}
                        onClick={() => props.onSetCustomerType('CASH')}
                    >
                        {UI.cash}
                    </button>
                    <button
                        className="btn btn-secondary"
                        style={props.customerType === 'BORROWER' ? { borderColor: 'var(--accent)' } : {}}
                        onClick={() => props.onSetCustomerType('BORROWER')}
                    >
                        {UI.borrower}
                    </button>
                </div>
            </div>

            <button className="btn btn-primary" onClick={props.onSaveCustomer} disabled={props.savingCustomer}>
                {primaryLabel}
            </button>

            {props.editingCustomerId && (
                <button className="btn btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={props.onCancelCustomerEdit}>
                    {UI.cancel}
                </button>
            )}

            <div style={{ marginTop: '0.75rem', opacity: 0.8 }}>
                {props.customersCount === 0
                    ? UI.emptyList
                    : formatUiString(UI.totalTemplate, { count: props.customersCount })}
            </div>
        </div>
    );
}

function CustomersListCard(props: SellerCustomerOnboardingSectionProps): React.JSX.Element {
    if (props.customers.length === 0) {
        return (
            <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
                <h3>{UI.listTitle}</h3>
                <p style={{ marginTop: '0.5rem', opacity: 0.8 }}>{UI.emptyList}</p>
            </div>
        );
    }

    return (
        <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
            <h3>{UI.listTitle}</h3>
            <div className="table-wrapper" style={{ marginTop: '0.75rem' }}>
                <table>
                    <thead>
                        <tr>
                            <th>{UI.customerNameLabel}</th>
                            <th>{UI.phoneLabel}</th>
                            <th>{UI.fullAddressLabel}</th>
                            <th>{UI.customerTypeLabel}</th>
                            <th>{UI.actionsLabel}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {props.customers.map((customer) => (
                            <tr key={customer.id}>
                                <td>{customer.name}</td>
                                <td>{customer.phone || UI.defaultValue}</td>
                                <td>{customer.address || UI.defaultValue}</td>
                                <td>{customer.type}</td>
                                <td>
                                    <button className="btn btn-secondary btn-sm" onClick={() => props.onEditCustomer(customer)}>
                                        {UI.editCustomer}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export function SellerCustomerOnboardingSection(props: SellerCustomerOnboardingSectionProps): React.JSX.Element {
    return (
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 560px', minWidth: 320 }}>
                <CustomerFormCard {...props} />
                <CustomerActionsCard {...props} />
                <CustomersListCard {...props} />
            </div>

            <div style={{ flex: '0 1 320px', minWidth: 280 }}>
                <div className="card" style={{ padding: '1rem', borderLeft: '2px solid var(--accent)' }}>
                    <h3 style={{ marginBottom: '0.5rem' }}>{UI.onboardingNoteTitle}</h3>
                    <p style={{ opacity: 0.8, fontStyle: 'italic' }}>{UI.onboardingNoteBody}</p>
                    <ul style={{ marginTop: '0.75rem', paddingLeft: '1.2rem', opacity: 0.85 }}>
                        <li>{UI.onboardingTipAddress}</li>
                        <li>{UI.onboardingTipPhone}</li>
                    </ul>
                </div>

                <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
                    <div style={{ opacity: 0.7, fontSize: '0.85rem' }}>{UI.onboardingVisualTitle}</div>
                    <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{UI.onboardingVisualSubtitle}</div>
                </div>
            </div>
        </div>
    );
}
