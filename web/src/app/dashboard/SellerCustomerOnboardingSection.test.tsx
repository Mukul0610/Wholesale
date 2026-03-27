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
        customersCount: 0,
        onSetCustomerName: vi.fn(),
        onSetCustomerPhone: vi.fn(),
        onSetCustomerAddress: vi.fn(),
        onSetCustomerType: vi.fn(),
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
});
