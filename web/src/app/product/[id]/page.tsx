'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { API_ENDPOINTS, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { ProductDetailResponse } from '@/lib/types';

const UI = UI_STRINGS.product;

type ProductDetail = ProductDetailResponse['product'];
type ProductDetailState = {
    loading: boolean;
    error: string;
    product: ProductDetail | null;
};

function useProductDetails(id: string): ProductDetailState {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [product, setProduct] = useState<ProductDetail | null>(null);

    const url = useMemo(
        () => (id ? `${API_ENDPOINTS.resources.products}/${encodeURIComponent(id)}` : ''),
        [id],
    );

    useEffect(() => {
        async function load(): Promise<void> {
            if (!url) {
                setLoading(false);
                setError(UI.notFound);
                setProduct(null);
                return;
            }

            try {
                setLoading(true);
                setError('');
                const res = await fetch(url);
                const body = await res.json();
                if (!res.ok) {
                    setError(body.error || UI.fallbackLoadError);
                    setProduct(null);
                    return;
                }
                if (!body.product) {
                    setProduct(null);
                    setError(UI.notFound);
                    return;
                }
                setProduct(body.product);
            } catch {
                setError(UI.fallbackLoadError);
                setProduct(null);
            } finally {
                setLoading(false);
            }
        }

        void load();
    }, [url]);

    return { loading, error, product };
}

/** Collect all available images from the product + variants into a flat list. */
function collectAllImages(product: ProductDetail): string[] {
    const urls: string[] = [];
    const seen = new Set<string>();
    const add = (url: string | null | undefined): void => {
        if (url && !seen.has(url)) {
            seen.add(url);
            urls.push(url);
        }
    };

    add(product.image);
    if (Array.isArray(product.images)) {
        product.images.forEach(add);
    }
    if (Array.isArray(product.variants)) {
        product.variants.forEach((v) => add(v.image));
    }
    return urls;
}

function LoadingState(): React.JSX.Element {
    return (
        <div className="loading" style={{ minHeight: '50vh' }}>
            <div className="spinner" role="status" aria-label={UI.loading}></div>
        </div>
    );
}

function ErrorState({ message }: { message: string }): React.JSX.Element {
    return (
        <div className="container fade-in" style={{ paddingTop: '1rem' }}>
            <div className="alert alert-error">{message}</div>
        </div>
    );
}

/* ── Download Helper ─────────────────────────────────────── */

async function downloadImage(url: string, filename = 'product-image'): Promise<void> {
    try {
        const res = await fetch(url, { mode: 'cors' });
        const blob = await res.blob();
        const ext = blob.type.split('/')[1] || 'jpg';
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `${filename}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(objectUrl);
    } catch {
        // Fallback: open in new tab so user can save manually
        window.open(url, '_blank');
    }
}

/* ── Lightbox ─────────────────────────────────────────────── */

function Lightbox({
    images,
    index,
    onClose,
    onNavigate,
}: {
    images: string[];
    index: number;
    onClose: () => void;
    onNavigate: (i: number) => void;
}): React.JSX.Element {
    useEffect(() => {
        function onKey(e: KeyboardEvent): void {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft' && index > 0) onNavigate(index - 1);
            if (e.key === 'ArrowRight' && index < images.length - 1) onNavigate(index + 1);
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [index, images.length, onClose, onNavigate]);

    return (
        <div className="product-lightbox" onClick={onClose}>
            <button className="product-lightbox-close" onClick={onClose} aria-label="Close">
                ✕
            </button>

            <button
                className="product-lightbox-download"
                aria-label="Download image"
                title="Download image"
                onClick={(e) => {
                    e.stopPropagation();
                    void downloadImage(images[index], `product-image-${index + 1}`);
                }}
            >
                ⬇
            </button>

            {index > 0 && (
                <button
                    className="product-lightbox-nav prev"
                    aria-label="Previous image"
                    onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(index - 1);
                    }}
                >
                    ‹
                </button>
            )}

            <img
                src={images[index]}
                alt={`Image ${index + 1}`}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'default' }}
            />

            {index < images.length - 1 && (
                <button
                    className="product-lightbox-nav next"
                    aria-label="Next image"
                    onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(index + 1);
                    }}
                >
                    ›
                </button>
            )}

            {images.length > 1 && (
                <div className="product-lightbox-counter">
                    {index + 1} / {images.length}
                </div>
            )}
        </div>
    );
}

/* ── Image Gallery ────────────────────────────────────────── */

function ProductImageGallery({
    product,
    allImages,
    onOpenLightbox,
}: {
    product: ProductDetail;
    allImages: string[];
    onOpenLightbox: (index: number) => void;
}): React.JSX.Element {
    const [activeIndex, setActiveIndex] = useState(0);
    const mainImage = allImages[activeIndex] || null;

    if (allImages.length === 0) {
        return (
            <div>
                <div className="product-detail-image">
                    <div style={{ fontSize: 48 }}>{product.category?.icon || '📦'}</div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="product-detail-image" onClick={() => onOpenLightbox(activeIndex)}>
                {mainImage ? (
                    <img src={mainImage} alt={product.name} />
                ) : (
                    <div style={{ fontSize: 48 }}>{product.category?.icon || '📦'}</div>
                )}
            </div>

            {allImages.length > 1 && (
                <div className="product-gallery-thumbs">
                    {allImages.map((url, i) => (
                        <button
                            key={url}
                            className={`product-gallery-thumb${i === activeIndex ? ' active' : ''}`}
                            onClick={() => setActiveIndex(i)}
                            aria-label={`View image ${i + 1}`}
                        >
                            <img src={url} alt={`Thumbnail ${i + 1}`} />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/* ── Price ─────────────────────────────────────────────────── */

function ProductPrice({ product }: { product: ProductDetail }): React.JSX.Element {
    const content = formatUiString(UI_STRINGS.dashboardBuyer.products.pricePerUnitTemplate, {
        price: product.price.toLocaleString(),
        unit: product.unit,
    });

    return <div className="product-detail-price">{content}</div>;
}

/* ── Description ──────────────────────────────────────────── */

function ProductDescription({ product }: { product: ProductDetail }): React.JSX.Element | null {
    if (!product.description) return null;
    return <div className="product-detail-description">{product.description}</div>;
}

/* ── Meta (stock / min-order / unit) ──────────────────────── */

function ProductMeta({ product }: { product: ProductDetail }): React.JSX.Element {
    return (
        <div className="product-detail-meta" style={{ marginTop: '0.75rem' }}>
            <div className="product-detail-meta-item">
                <span>📦</span> {formatUiString(UI.stockTemplate, { count: product.stock })}
            </div>
            <div className="product-detail-meta-item">
                <span>📋</span> {formatUiString(UI.minOrderTemplate, { count: product.minOrder })}
            </div>
            <div className="product-detail-meta-item">
                <span>📐</span> {formatUiString(UI.unitTemplate, { unit: product.unit })}
            </div>
            {product.category && (
                <div className="product-detail-meta-item">
                    <span>{product.category.icon || '🏷️'}</span> {product.category.name}
                </div>
            )}
        </div>
    );
}

/* ── Technical Specs ──────────────────────────────────────── */

function ProductSpecs({ product }: { product: ProductDetail }): React.JSX.Element | null {
    const specs: Array<{ label: string; value: string }> = [];

    if (product.material) specs.push({ label: 'Material', value: product.material });
    if (product.soleType) specs.push({ label: 'Sole Type', value: product.soleType });
    if (product.targetAudience) {
        const labels: Record<string, string> = {
            GIRL_KIDS: 'Girl Kids',
            BOY_KIDS: 'Boy Kids',
            GIRL_ADULT: 'Girl Adult',
            BOY_ADULT: 'Boy Adult',
        };
        specs.push({ label: 'Target Audience', value: labels[product.targetAudience] || product.targetAudience });
    }
    if (product.sizeStart && product.sizeEnd) {
        specs.push({ label: 'Size Range', value: `${product.sizeStart} - ${product.sizeEnd}` });
    }
    if (product.sku) specs.push({ label: 'SKU', value: product.sku });

    if (specs.length === 0) return null;

    return (
        <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                🛠️ Technical Specs
            </h3>
            <div className="product-specs-grid">
                {specs.map((spec) => (
                    <div key={spec.label} className="product-spec-item">
                        <div className="product-spec-label">{spec.label}</div>
                        <div className="product-spec-value">{spec.value}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ── Articles / Variants ──────────────────────────────────── */

function ProductArticles({
    product,
    onOpenLightbox,
    allImages,
}: {
    product: ProductDetail;
    onOpenLightbox: (index: number) => void;
    allImages: string[];
}): React.JSX.Element | null {
    if (!Array.isArray(product.variants) || product.variants.length === 0) {
        return null;
    }

    return (
        <div className="product-articles-section">
            <div className="product-articles-title">
                🧩 {UI.variantsTitle}
                <span className="count-badge">{product.variants.length}</span>
            </div>

            {product.variants.map((variant) => {
                const lightboxIndex = variant.image ? allImages.indexOf(variant.image) : -1;

                const displayPrice = variant.price ?? product.price;
                const displayUnit = variant.unit || product.unit;
                const displayMinOrder = variant.minOrder ?? product.minOrder;
                const displaySku = variant.sku || product.sku;
                const displayAudience = variant.targetAudience || product.targetAudience;

                // Format audience string nicely
                const audienceMap: Record<string, string> = {
                    'GIRL_KIDS': 'Girls',
                    'BOY_KIDS': 'Boys',
                    'GIRL_ADULT': 'Women',
                    'BOY_ADULT': 'Men'
                };
                const formattedAudience = displayAudience ? (audienceMap[displayAudience] || displayAudience) : null;

                return (
                    <div key={variant.id} className="product-article-card" style={{ display: 'flex', gap: '1rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '12px', marginBottom: '1rem' }}>
                        <div
                            className="product-article-image"
                            onClick={() => {
                                if (lightboxIndex >= 0) onOpenLightbox(lightboxIndex);
                            }}
                            style={{ flexShrink: 0, width: '100px', height: '100px', borderRadius: '8px', overflow: 'hidden', cursor: lightboxIndex >= 0 ? 'pointer' : 'default' }}
                        >
                            {variant.image ? (
                                <img src={variant.image} alt={variant.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <div className="placeholder-icon" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-color)', color: 'var(--text-secondary)' }}>📷</div>
                            )}
                        </div>

                        <div className="product-article-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <div className="product-article-name" style={{ fontSize: '1.1rem', fontWeight: 600 }}>{variant.name}</div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
                                <div style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '1.1rem' }}>
                                    ${Number(displayPrice).toLocaleString()} <span style={{ fontWeight: 400, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>/ {displayUnit}</span>
                                </div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                    Min. Order: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{displayMinOrder} {displayUnit}s</span>
                                </div>
                            </div>

                            <div className="product-article-stock" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                                {formattedAudience && (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                                        • Target: <span style={{ color: 'var(--text-primary)' }}>{formattedAudience}</span>
                                    </span>
                                )}
                            </div>

                            {/* Show sizes either from the old sizes array OR the new sizeStart/sizeEnd fields */}
                            {(variant.sizes?.length > 0 || (variant.sizeStart && variant.sizeEnd)) && (
                                <div className="product-article-sizes" style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Sizes:</span>
                                    {variant.sizeStart && variant.sizeEnd ? (
                                        <span className="size-chip" style={{ background: 'var(--surface-color)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85rem' }}>
                                            {variant.sizeStart} - {variant.sizeEnd}
                                        </span>
                                    ) : (
                                        variant.sizes.map((size) => (
                                            <span key={size} className="size-chip" style={{ background: 'var(--surface-color)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85rem' }}>
                                                {size}
                                            </span>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/* ── All Images Grid ──────────────────────────────────────── */

function AllImagesGrid({
    allImages,
    onOpenLightbox,
}: {
    allImages: string[];
    onOpenLightbox: (index: number) => void;
}): React.JSX.Element | null {
    if (allImages.length <= 1) return null;

    return (
        <div className="product-all-images-section">
            <div className="product-all-images-title">
                🖼️ All Images
                <span className="count-badge" style={{
                    background: 'rgba(108, 92, 231, 0.15)',
                    color: 'var(--accent-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.6rem',
                    borderRadius: 'var(--radius-xl)',
                }}>
                    {allImages.length}
                </span>
            </div>
            <div className="product-all-images-grid">
                {allImages.map((url, i) => (
                    <div
                        key={url}
                        className="gallery-item"
                        onClick={() => onOpenLightbox(i)}
                    >
                        <img src={url} alt={`Product image ${i + 1}`} />
                        <button
                            className="gallery-item-download"
                            aria-label={`Download image ${i + 1}`}
                            title="Download image"
                            onClick={(e) => {
                                e.stopPropagation();
                                void downloadImage(url, `product-image-${i + 1}`);
                            }}
                        >
                            ⬇
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ── Main Detail Layout ───────────────────────────────────── */

function ProductDetails({ product }: { product: ProductDetail }): React.JSX.Element {
    const allImages = useMemo(() => collectAllImages(product), [product]);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    const openLightbox = useCallback((i: number) => setLightboxIndex(i), []);
    const closeLightbox = useCallback(() => setLightboxIndex(null), []);
    const navigateLightbox = useCallback((i: number) => setLightboxIndex(i), []);

    return (
        <div className="container fade-in" style={{ paddingTop: '1rem' }}>
            <div className="product-detail">
                {/* Left: Image Gallery */}
                <ProductImageGallery
                    product={product}
                    allImages={allImages}
                    onOpenLightbox={openLightbox}
                />

                {/* Right: Product Info */}
                <div className="product-detail-info">
                    <h1>{product.name}</h1>
                    <ProductPrice product={product} />
                    <ProductDescription product={product} />
                    <ProductMeta product={product} />
                    <ProductSpecs product={product} />
                </div>
            </div>

            {/* Articles / Variants */}
            <ProductArticles
                product={product}
                onOpenLightbox={openLightbox}
                allImages={allImages}
            />

            {/* All Images Grid */}
            <AllImagesGrid allImages={allImages} onOpenLightbox={openLightbox} />

            {/* Lightbox */}
            {lightboxIndex !== null && (
                <Lightbox
                    images={allImages}
                    index={lightboxIndex}
                    onClose={closeLightbox}
                    onNavigate={navigateLightbox}
                />
            )}
        </div>
    );
}

export default function ProductPage(): React.JSX.Element {
    const params = useParams<{ id: string }>();
    const id = typeof params?.id === 'string' ? params.id : '';
    const { loading, error, product } = useProductDetails(id);

    if (loading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} />;
    }

    if (!product) {
        return <ErrorState message={UI.notFound} />;
    }

    return <ProductDetails product={product} />;
}
