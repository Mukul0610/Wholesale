import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SellerCustomerOnboardingSection } from './SellerCustomerOnboardingSection';
import { UI_STRINGS } from '@/lib/constants';

const UI = UI_STRINGS.dashboardSeller.customers;

function createProps() {
    return {
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        customerType: 'CASH' as const,
        customerPhotoUrl: '',
        uploadingCustomerPhoto: false,
        savingCustomer: false,
        editingCustomerId: null,
        customersCount: 0,
        customers: [],
        onSetCustomerName: vi.fn(),
        onSetCustomerPhone: vi.fn(),
        onSetCustomerAddress: vi.fn(),
        onSetCustomerType: vi.fn(),
        onEditCustomer: vi.fn(),
        onCancelCustomerEdit: vi.fn(),
        onCustomerPhotoSelected: vi.fn(),
        onSaveCustomer: vi.fn(),
    };
}

describe('SellerCustomerOnboardingSection', () => {
    it('handles name/phone/address inputs and save click', () => {
        const props = createProps();
        const { getByPlaceholderText, getByText } = render(
            <SellerCustomerOnboardingSection {...props} />,
        );

        fireEvent.change(getByPlaceholderText(UI.namePlaceholder), { target: { value: 'Acme Traders' } });
        fireEvent.change(getByPlaceholderText(UI.phonePlaceholder), { target: { value: '+91 9999999999' } });
        fireEvent.change(getByPlaceholderText(UI.addressPlaceholder), { target: { value: 'Main Street' } });

        fireEvent.click(getByText(UI.cash));
        fireEvent.click(getByText(UI.borrower));
        fireEvent.click(getByText(UI.saveCustomer));

        expect(props.onSetCustomerName).toHaveBeenCalledWith('Acme Traders');
        expect(props.onSetCustomerPhone).toHaveBeenCalledWith('+91 9999999999');
        expect(props.onSetCustomerAddress).toHaveBeenCalledWith('Main Street');
        expect(props.onSetCustomerType).toHaveBeenCalledWith('CASH');
        expect(props.onSetCustomerType).toHaveBeenCalledWith('BORROWER');
        expect(props.onSaveCustomer).toHaveBeenCalled();
    });

    it('handles photo input and renders summary state', () => {
        const props = {
            ...createProps(),
            customerPhotoUrl: 'https://example.com/photo.jpg',
            customersCount: 3,
            customers: [
                {
                    id: 'c1',
                    name: 'Acme Traders',
                    type: 'CASH' as const,
                    createdAt: '2026-04-01T10:00:00.000Z',
                    phone: '+91 9000000000',
                    address: 'Main Street',
                },
            ],
        };

        const { getByTestId, getByAltText, getByText } = render(
            <SellerCustomerOnboardingSection {...props} />,
        );

        const file = new File(['x'], 'customer.png', { type: 'image/png' });
        fireEvent.change(getByTestId('customer-photo-input'), {
            target: { files: [file] },
        });

        expect(props.onCustomerPhotoSelected).toHaveBeenCalled();
        expect(getByAltText(UI.customerPhotoAlt)).toBeTruthy();
        expect(getByText('3 total')).toBeTruthy();
        expect(getByText(UI.listTitle)).toBeTruthy();
        expect(getByText('Acme Traders')).toBeTruthy();
    });

    it('renders uploading/saving labels and borrower selection style branch', () => {
        const props = {
            ...createProps(),
            customerType: 'BORROWER' as const,
            uploadingCustomerPhoto: true,
            savingCustomer: true,
        };

        const { getByText } = render(<SellerCustomerOnboardingSection {...props} />);

        expect(getByText(UI.uploadingPhoto)).toBeTruthy();
        expect(getByText(UI.savingCustomer)).toBeTruthy();
        expect(getByText(UI.borrower)).toBeTruthy();
    });

    it('renders edit mode actions and row edit button', () => {
        const props = {
            ...createProps(),
            editingCustomerId: 'c1',
            customers: [
                {
                    id: 'c1',
                    name: 'Acme Traders',
                    type: 'CASH' as const,
                    createdAt: '2026-04-01T10:00:00.000Z',
                    phone: '9876543210',
                    address: 'Main Street',
                },
            ],
        };

        const { getByText } = render(<SellerCustomerOnboardingSection {...props} />);

        expect(getByText(UI.editClientProfileTitle)).toBeTruthy();
        expect(getByText(UI.updateCustomer)).toBeTruthy();
        fireEvent.click(getByText(UI.cancel));
        fireEvent.click(getByText(UI.editCustomer));

        expect(props.onCancelCustomerEdit).toHaveBeenCalled();
        expect(props.onEditCustomer).toHaveBeenCalledWith(props.customers[0]);
    });
});
