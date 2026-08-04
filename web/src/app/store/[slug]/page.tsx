'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { API_ENDPOINTS } from '@/lib/constants';
import type { StorefrontResponse } from '@/lib/types';
import {
    ALL_AUDIENCE,
    ALL_SIZE,
    SORT_KEYS,
    SORT_OPTIONS,
    STOREFRONT_UI,
    StorefrontFilters,
    StorefrontHeader,
    StorefrontProductGrid,
    buildAudienceOptions,
    buildSizeOptions,
    matchesAudience,
    matchesSize,
    sortProducts,
    type SortKey,
} from './storefrontHelpers';

const UI = STOREFRONT_UI;
const STORES_ENDPOINT = API_ENDPOINTS.stores;

export default function StorefrontPage(): React.JSX.Element {
    const params = useParams<{ slug: string }>();
    const searchParams = useSearchParams();

    const slug = typeof params?.slug === 'string' ? params.slug : '';
    const token = searchParams.get('token');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState<StorefrontResponse | null>(null);
    const [audience, setAudience] = useState(ALL_AUDIENCE);
    const [size, setSize] = useState(ALL_SIZE);
    const [sortKey, setSortKey] = useState<SortKey>(SORT_KEYS.priceAsc);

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

    const products = useMemo(() => data?.products ?? [], [data]);
    const sortOptions = SORT_OPTIONS;
    const audienceOptions = useMemo(
        () => buildAudienceOptions(products),
        [products],
    );
    const sizeOptions = useMemo(
        () => buildSizeOptions(products),
        [products],
    );
    const filteredProducts = useMemo(() => {
        const filtered = products.filter(
            (product) => matchesAudience(product, audience) && matchesSize(product, size),
        );
        return sortProducts(filtered, sortKey);
    }, [audience, size, products, sortKey]);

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

    return (
        <div className="container fade-in" style={{ paddingTop: '1rem' }}>
            <StorefrontHeader store={data.store} />
            <h2 style={{ marginTop: '1rem' }}>{UI.productsTitle}</h2>
            <StorefrontFilters
                audience={audience}
                size={size}
                sortKey={sortKey}
                audienceOptions={audienceOptions}
                sizeOptions={sizeOptions}
                sortOptions={sortOptions}
                onAudienceChange={setAudience}
                onSizeChange={setSize}
                onSortChange={setSortKey}
            />
            <StorefrontProductGrid products={filteredProducts} />
        </div>
    );
}
