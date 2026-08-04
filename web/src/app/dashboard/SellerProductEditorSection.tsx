'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { API_ENDPOINTS, UI_STRINGS } from '@/lib/constants';
import type { Category } from '@/lib/types';
import type { ProductForm, ProductVariantForm } from './sellerProductForm';
import { emptyVariantForm } from './sellerProductForm';
import { SellerProductEditorImagesAndInfo } from './SellerProductEditorImagesAndInfo';
import { SellerProductEditorPricingAndVariants } from './SellerProductEditorPricingAndVariants';

const UI = UI_STRINGS.dashboardSeller.products;

function newLocalId(): string {
    const maybe = globalThis.crypto?.randomUUID?.();
    if (typeof maybe === 'string' && maybe.length > 0) {
        return maybe;
    }
    return `tmp_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function unitOptions(): Array<{ value: string; label: string }> {
    return [
        { value: 'loose', label: UI.unitLoose },
        { value: 'box', label: UI.unitBox },
    ];
}

async function uploadFileToR2(file: File): Promise<string> {
    const formData = new FormData();
    formData.set('file', file);

    const res = await fetch(API_ENDPOINTS.resources.upload, { method: 'POST', body: formData });
    const data = (await res.json()) as { url?: unknown; error?: unknown };
    if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : UI.uploadError);
    }

    if (typeof data.url !== 'string' || data.url.trim().length === 0) {
        throw new Error(UI.uploadError);
    }

    return data.url;
}

function clampImages(list: string[]): string[] {
    return list.slice(0, 5);
}

export function SellerProductEditorSection(props: {
    mode: 'new' | 'edit';
    categories: Category[];
    saving: boolean;
    productForm: ProductForm;
    onSetProductForm: (updater: (prev: ProductForm) => ProductForm) => void;
    onDiscard: () => void;
    onSave: () => void;
    onError: (text: string) => void;
}): React.JSX.Element {
    const imageInputRef = useRef<HTMLInputElement | null>(null);
    const variantInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

    const [step, setStep] = useState<1 | 2>(1);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [uploadingVariantIds, setUploadingVariantIds] = useState<Record<string, boolean>>({});

    const title = props.mode === 'edit'
        ? UI_STRINGS.dashboardSeller.header.editProduct
        : UI_STRINGS.dashboardSeller.header.addNewProduct;

    const units = useMemo(() => unitOptions(), []);

    // Check if step 1 fields are filled enough to proceed
    const canProceedToStep2 = Boolean(
        props.productForm.name?.trim() &&
        props.productForm.description?.trim(),
    );

    const handlePickImages = useCallback((): void => {
        const canUploadMoreImages = props.productForm.images.length < 5 && !uploadingImages;
        if (!canUploadMoreImages) return;
        imageInputRef.current?.click();
    }, [props.productForm.images.length, uploadingImages]);

    const handleImagesSelected = useCallback(async (files: FileList | null): Promise<void> => {
        if (!files || files.length === 0) return;

        const remaining = 5 - props.productForm.images.length;
        const selected = Array.from(files).slice(0, Math.max(0, remaining));
        if (selected.length === 0) return;

        try {
            setUploadingImages(true);
            const urls = await Promise.all(selected.map(uploadFileToR2));
            props.onSetProductForm((prev) => ({ ...prev, images: clampImages([...prev.images, ...urls]) }));
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : UI.uploadError;
            props.onError(msg);
        } finally {
            setUploadingImages(false);
            if (imageInputRef.current) {
                imageInputRef.current.value = '';
            }
        }
    }, [props]);

    const handleRemoveImage = useCallback((url: string): void => {
        props.onSetProductForm((prev) => ({ ...prev, images: prev.images.filter((i) => i !== url) }));
    }, [props]);

    const handleAddVariant = useCallback((): void => {
        const v: ProductVariantForm = {
            ...emptyVariantForm(),
            id: newLocalId(),
        };
        props.onSetProductForm((prev) => ({ ...prev, variants: [...prev.variants, v] }));
    }, [props]);

    const handleRemoveVariant = useCallback((id: string): void => {
        props.onSetProductForm((prev) => ({ ...prev, variants: prev.variants.filter((v) => v.id !== id) }));
    }, [props]);

    const handlePickVariantImage = useCallback((variantId: string): void => {
        const ref = variantInputRefs.current[variantId];
        ref?.click();
    }, []);

    const handleRegisterVariantInput = useCallback((id: string, el: HTMLInputElement | null): void => {
        variantInputRefs.current[id] = el;
    }, []);

    const handleVariantFileSelected = useCallback(async (variantId: string, files: FileList | null): Promise<void> => {
        const file = files && files.length > 0 ? files[0] : null;
        if (!file) return;

        try {
            setUploadingVariantIds((prev) => ({ ...prev, [variantId]: true }));
            const url = await uploadFileToR2(file);
            props.onSetProductForm((prev) => ({
                ...prev,
                variants: prev.variants.map((v) => (v.id === variantId ? { ...v, image: url } : v)),
            }));
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : UI.uploadError;
            props.onError(msg);
        } finally {
            setUploadingVariantIds((prev) => ({ ...prev, [variantId]: false }));
            const ref = variantInputRefs.current[variantId];
            if (ref) {
                ref.value = '';
            }
        }
    }, [props]);

    const handleNextStep = useCallback((): void => {
        if (canProceedToStep2) setStep(2);
    }, [canProceedToStep2]);

    const handleBackStep = useCallback((): void => {
        setStep(1);
    }, []);

    return (
        <div>
            {/* Header bar */}
            <div className="flex-between mb-3">
                <div>
                    <h1 className="page-title">{title}</h1>
                    {/* Step indicator */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', alignItems: 'center' }}>
                        <div
                            style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                background: 'var(--primary)',
                                color: '#fff',
                            }}
                        >
                            1
                        </div>
                        <div
                            style={{
                                width: 40,
                                height: 2,
                                background: step === 2 ? 'var(--primary)' : 'var(--border-color)',
                                transition: 'background 0.3s',
                            }}
                        />
                        <div
                            style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                background: step === 2 ? 'var(--primary)' : 'var(--border-color)',
                                color: step === 2 ? '#fff' : 'var(--text-secondary)',
                                transition: 'all 0.3s',
                            }}
                        >
                            2
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" onClick={props.onDiscard}>
                        {UI.discard}
                    </button>
                </div>
            </div>

            {/* Step Content */}
            {step === 1 ? (
                <div>
                    <SellerProductEditorImagesAndInfo
                        categories={props.categories}
                        productForm={props.productForm}
                        uploadingImages={uploadingImages}
                        imageInputRef={imageInputRef}
                        onPickImages={handlePickImages}
                        onImagesSelected={(files) => void handleImagesSelected(files)}
                        onRemoveImage={handleRemoveImage}
                        onSetProductForm={props.onSetProductForm}
                    />

                    <div style={{ maxWidth: 720, margin: '1.5rem auto 0', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            className="btn btn-primary"
                            onClick={handleNextStep}
                            disabled={!canProceedToStep2}
                            style={{ minWidth: 140, fontSize: '1rem', padding: '0.75rem 1.5rem' }}
                        >
                            {UI.nextStep}
                        </button>
                    </div>
                </div>
            ) : (
                <div>
                    <SellerProductEditorPricingAndVariants
                        productForm={props.productForm}
                        units={units}
                        uploadingVariantIds={uploadingVariantIds}
                        registerVariantInput={handleRegisterVariantInput}
                        onSetProductForm={props.onSetProductForm}
                        onAddVariant={handleAddVariant}
                        onRemoveVariant={handleRemoveVariant}
                        onPickVariantImage={handlePickVariantImage}
                        onVariantFilesSelected={(id, files) =>
                            void handleVariantFileSelected(id, files)
                        }
                    />

                    <div style={{
                        maxWidth: 720,
                        margin: '1.5rem auto 0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                    }}>
                        <button
                            className="btn btn-secondary"
                            onClick={handleBackStep}
                            style={{ minWidth: 120, fontSize: '1rem', padding: '0.75rem 1.5rem' }}
                        >
                            {UI.backStep}
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={props.onSave}
                            disabled={props.saving || props.productForm.variants.length === 0}
                            style={{ minWidth: 160, fontSize: '1rem', padding: '0.75rem 1.5rem' }}
                        >
                            {props.saving ? UI.uploading : UI.saveAndPublish}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
