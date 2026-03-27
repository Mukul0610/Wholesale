'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { API_ENDPOINTS, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { StorefrontResponse } from '@/lib/types';

const UI = UI_STRINGS.storefront ?? {
    storeNotFound: 'Store not found',
    fallbackLoadError: 'Failed to load store',
    productsTitle: 'Products',
    lockedPrice: 'Price hidden',
};

const STORES_ENDPOINT = API_ENDPOINTS.stores;

function getProductPreviewImage(product: { image?: string | null; images?: string[] }): string | null {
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

export default function StorefrontPage(): React.JSX.Element {
    const params = useParams<{ slug: string }>();
    const searchParams = useSearchParams();

    const slug = typeof params?.slug === 'string' ? params.slug : '';
    const token = searchParams.get('token');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState<StorefrontResponse | null>(null);

    const url = useMemo(() => {
        if (!slug) {
            return '';
        }

        const qs = new URLSearchParams();
        if (typeof token === 'string' && token.trim()) {
            qs.set('token', token.trim());
        }
        const query = qs.toString();
        return query
            ? `${STORES_ENDPOINT}/${encodeURIComponent(slug)}?${query}`
            : `${STORES_ENDPOINT}/${encodeURIComponent(slug)}`;
    }, [slug, token]);

    useEffect(() => {
        async function load(): Promise<void> {
            if (!url) {
                setLoading(false);
                setError(UI.storeNotFound);
                return;
            }

            try {
                setLoading(true);
                setError('');
                const res = await fetch(url);
                const body = (await res.json()) as Partial<StorefrontResponse> & { error?: string };

                if (!res.ok) {
                    setError(body.error || UI.fallbackLoadError);
                    setData(null);
                    return;
                }

                if (!body.store || !Array.isArray(body.products)) {
                    setData(null);
                    return;
                }

                setData(body as StorefrontResponse);
            } catch {
                setError(UI.fallbackLoadError);
                setData(null);
            } finally {
                setLoading(false);
            }
        }

        void load();
    }, [url]);

    if (loading) {
        return (
            <div className="loading" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container fade-in" style={{ paddingTop: '1rem' }}>
                <div className="alert alert-error">{error}</div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="container fade-in" style={{ paddingTop: '1rem' }}>
                <div className="alert alert-error">{UI.fallbackLoadError}</div>
            </div>
        );
    }

    const storeTitle = data.store.displayName || data.store.slug || data.store.sellerName;

    return (
        <div className="container fade-in" style={{ paddingTop: '1rem' }}>
            <div className="flex-between mb-3">
                <div>
                    <h1 className="page-title">{storeTitle}</h1>
                    {data.store.description && (
                        <div style={{ opacity: 0.8, marginTop: '0.25rem' }}>{data.store.description}</div>
                    )}
                </div>
            </div>

            <h2 style={{ marginTop: '1rem' }}>{UI.productsTitle}</h2>

            <div className="product-grid" style={{ marginTop: '1rem' }}>
                {data.products.map((product) => {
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
                                {product.priceVisible
                                    ? formatUiString(UI_STRINGS.dashboardBuyer.products.pricePerUnitTemplate, {
                                        price: product.price.toLocaleString(),
                                        unit: product.unit,
                                    })
                                    : UI.lockedPrice}
                            </div>
                        </div>
                    </div>
                    );
                })}
            </div>
        </div>
    );
}
