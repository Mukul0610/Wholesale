'use client';

import { useCallback, useState } from 'react';
import { API_ENDPOINTS, CUSTOMER_TYPES, UI_STRINGS } from '@/lib/constants';
import type { Customer } from '@/lib/types';

const UI = UI_STRINGS.dashboardSeller.customers;

export function useSellerCustomerOnboarding(params: {
    fetchCustomers: () => Promise<void>;
    showError: (text: string) => void;
    showSuccess: (text: string) => void;
}): {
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
    handleCustomerPhotoSelected: (files: FileList | null) => Promise<void>;
    handleSaveCustomer: () => Promise<void>;
} {
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [customerPhotoUrl, setCustomerPhotoUrl] = useState('');
    const [customerType, setCustomerType] = useState<Customer['type']>(CUSTOMER_TYPES.CASH);
    const [savingCustomer, setSavingCustomer] = useState(false);
    const [uploadingCustomerPhoto, setUploadingCustomerPhoto] = useState(false);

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

        try {
            setSavingCustomer(true);
            const res = await fetch(API_ENDPOINTS.resources.customers, {
                method: 'POST',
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

            setCustomerName('');
            setCustomerPhone('');
            setCustomerAddress('');
            setCustomerPhotoUrl('');
            setCustomerType(CUSTOMER_TYPES.CASH);

            await params.fetchCustomers();
            params.showSuccess(UI.successAdded);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : UI.fallbackSaveError;
            params.showError(msg);
        } finally {
            setSavingCustomer(false);
        }
    }, [
        customerAddress,
        customerName,
        customerPhone,
        customerPhotoUrl,
        customerType,
        params,
    ]);

    return {
        customerName,
        customerPhone,
        customerAddress,
        customerPhotoUrl,
        customerType,
        savingCustomer,
        uploadingCustomerPhoto,
        setCustomerName,
        setCustomerPhone,
        setCustomerAddress,
        setCustomerType,
        handleCustomerPhotoSelected,
        handleSaveCustomer,
    };
}
