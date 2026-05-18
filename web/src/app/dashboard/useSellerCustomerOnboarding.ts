'use client';

import { useCallback, useState } from 'react';
import { API_ENDPOINTS, CUSTOMER_PHONE_REGEX, CUSTOMER_TYPES, UI_STRINGS } from '@/lib/constants';
import type { Customer } from '@/lib/types';

const UI = UI_STRINGS.dashboardSeller.customers;

export function useSellerCustomerOnboarding(params: {
    fetchCustomers: () => Promise<void>;
    showError: (text: string) => void;
    showSuccess: (text: string) => void;
}): {
    editingCustomerId: string | null;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerPhotoUrl: string;
    customerType: Customer['type'];
    savingCustomer: boolean;
    uploadingCustomerPhoto: boolean;
    setCustomerName: (value: string) => void;
    setCustomerPhone: (value: string) => void;
    setCustomerAddress: (value: string) => void;
    setCustomerType: (value: Customer['type']) => void;
    startEditingCustomer: (customer: Customer) => void;
    cancelEditingCustomer: () => void;
    handleCustomerPhotoSelected: (files: FileList | null) => Promise<void>;
    handleSaveCustomer: () => Promise<void>;
} {
    const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [customerPhotoUrl, setCustomerPhotoUrl] = useState('');
    const [customerType, setCustomerType] = useState<Customer['type']>(CUSTOMER_TYPES.CASH);
    const [savingCustomer, setSavingCustomer] = useState(false);
    const [uploadingCustomerPhoto, setUploadingCustomerPhoto] = useState(false);

    const resetCustomerForm = useCallback((): void => {
        setEditingCustomerId(null);
        setCustomerName('');
        setCustomerPhone('');
        setCustomerAddress('');
        setCustomerPhotoUrl('');
        setCustomerType(CUSTOMER_TYPES.CASH);
    }, []);

    const setNormalizedCustomerPhone = useCallback((value: string): void => {
        const digitsOnly = value.replace(/\D/g, '');
        const normalized = digitsOnly.length <= 10 ? digitsOnly : digitsOnly.slice(-10);
        setCustomerPhone(normalized);
    }, []);

    const startEditingCustomer = useCallback((customer: Customer): void => {
        setEditingCustomerId(customer.id);
        setCustomerName(customer.name);
        setNormalizedCustomerPhone(customer.phone ?? '');
        setCustomerAddress(customer.address ?? '');
        setCustomerPhotoUrl(customer.photoUrl ?? '');
        setCustomerType(customer.type);
    }, [setNormalizedCustomerPhone]);

    const cancelEditingCustomer = useCallback((): void => {
        resetCustomerForm();
    }, [resetCustomerForm]);

    const handleCustomerPhotoSelected = useCallback(async (files: FileList | null): Promise<void> => {
        const file = files && files.length > 0 ? files[0] : null;
        if (!file) return;

        try {
            setUploadingCustomerPhoto(true);
            const formData = new FormData();
            formData.set('file', file);
            const res = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: formData });
            const data = await res.json();
            if (!res.ok || typeof data.url !== 'string' || !data.url.trim()) {
                throw new Error(data.error || UI.photoUploadError);
            }
            setCustomerPhotoUrl(data.url);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : UI.photoUploadError;
            params.showError(msg);
        } finally {
            setUploadingCustomerPhoto(false);
        }
    }, [params]);

    const handleSaveCustomer = useCallback(async (): Promise<void> => {
        if (!customerName.trim()) {
            params.showError(UI.customerNameRequired);
            return;
        }

        if (!CUSTOMER_PHONE_REGEX.test(customerPhone)) {
            params.showError(UI.customerPhoneInvalid);
            return;
        }

        try {
            setSavingCustomer(true);
            const method = editingCustomerId ? 'PUT' : 'POST';
            const endpoint = editingCustomerId
                ? `${API_ENDPOINTS.resources.customers}/${editingCustomerId}`
                : API_ENDPOINTS.resources.customers;

            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: customerName.trim(),
                    phone: customerPhone,
                    address: customerAddress,
                    photoUrl: customerPhotoUrl,
                    type: customerType,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || UI.fallbackSaveError);

            resetCustomerForm();

            await params.fetchCustomers();
            params.showSuccess(editingCustomerId ? UI.successUpdated : UI.successAdded);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : UI.fallbackSaveError;
            params.showError(msg);
        } finally {
            setSavingCustomer(false);
        }
    }, [
        customerAddress,
        editingCustomerId,
        customerName,
        customerPhone,
        customerPhotoUrl,
        customerType,
        params,
        resetCustomerForm,
    ]);

    return {
        editingCustomerId,
        customerName,
        customerPhone,
        customerAddress,
        customerPhotoUrl,
        customerType,
        savingCustomer,
        uploadingCustomerPhoto,
        setCustomerName,
        setCustomerPhone: setNormalizedCustomerPhone,
        setCustomerAddress,
        setCustomerType,
        startEditingCustomer,
        cancelEditingCustomer,
        handleCustomerPhotoSelected,
        handleSaveCustomer,
    };
}
