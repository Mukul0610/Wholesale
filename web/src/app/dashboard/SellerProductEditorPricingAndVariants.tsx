'use client';

import type React from 'react';
import { UI_STRINGS, formatUiString } from '@/lib/constants';
import type { ProductForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;

function getVariantHasImage(image: string): boolean {
  return image.trim().length > 0;
}

export function SellerProductEditorPricingAndVariants(props: {
  productForm: ProductForm;
  units: Array<{ value: string; label: string }>;
  uploadingVariantIds: Record<string, boolean>;
  registerVariantInput: (id: string, el: HTMLInputElement | null) => void;
  onSetProductForm: (updater: (prev: ProductForm) => ProductForm) => void;
  onAddVariant: () => void;
  onRemoveVariant: (id: string) => void;
  onPickVariantImage: (id: string) => void;
  onVariantFilesSelected: (id: string, files: FileList | null) => void;
  onAddSize: (variantId: string) => void;
  onRemoveSize: (variantId: string, size: string) => void;
}): React.JSX.Element {
  const {
    productForm,
    units,
    uploadingVariantIds,
    registerVariantInput,
    onSetProductForm,
    onAddVariant,
    onRemoveVariant,
    onPickVariantImage,
    onVariantFilesSelected,
    onAddSize,
    onRemoveSize,
  } = props;

  return (
    <div style={{ flex: '0 1 420px', minWidth: 320 }}>
      <div className="card" style={{ padding: '1rem' }}>
        <h2>{UI.pricingTitle}</h2>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '0.75rem',
          }}
        >
          <div className="form-group" style={{ flex: '1 1 200px' }}>
            <label className="form-label">{UI.minOrderLabel}</label>
            <input
              className="form-input"
              placeholder={UI.minOrderLabel}
              value={productForm.minOrder}
              onChange={(e) =>
                onSetProductForm((prev) => ({
                  ...prev,
                  minOrder: e.target.value,
                }))
              }
            />
          </div>

          <div className="form-group" style={{ flex: '1 1 160px' }}>
            <label className="form-label">{UI.unitLabel}</label>
            <select
              className="form-select"
              value={productForm.unit}
              onChange={(e) =>
                onSetProductForm((prev) => ({ ...prev, unit: e.target.value }))
              }
            >
              {units.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            marginTop: '0.75rem',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '0.5rem',
          }}
        >
          <div className="form-group">
            <label className="form-label">{UI.basePriceLabel}</label>
            <input
              className="form-input"
              placeholder={UI.basePricePlaceholder}
              value={productForm.price}
              onChange={(e) =>
                onSetProductForm((prev) => ({ ...prev, price: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">{UI.profitCashLabel}</label>
            <input
              className="form-input"
              placeholder={UI.profitCashPlaceholder}
              value={productForm.profitCash}
              onChange={(e) =>
                onSetProductForm((prev) => ({
                  ...prev,
                  profitCash: e.target.value,
                }))
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">{UI.profitBorrowLabel}</label>
            <input
              className="form-input"
              placeholder={UI.profitBorrowPlaceholder}
              value={productForm.profitBorrow}
              onChange={(e) =>
                onSetProductForm((prev) => ({
                  ...prev,
                  profitBorrow: e.target.value,
                }))
              }
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
        <div className="flex-between mb-2">
          <h2>{UI.articlesTitle}</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onAddVariant}
          >
            {UI.addArticle}
          </button>
        </div>

        {productForm.variants.length === 0 ? (
          <div style={{ opacity: 0.8 }}>{UI.emptyVariants}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {productForm.variants.map((variant) => {
              const uploadingVariant = Boolean(uploadingVariantIds[variant.id]);
              const hasImage = getVariantHasImage(variant.image);

              return (
                <div key={variant.id} className="card" style={{ padding: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onPickVariantImage(variant.id)}
                        disabled={uploadingVariant}
                      >
                        {uploadingVariant ? UI.uploading : UI.upload}
                      </button>

                      <input
                        ref={(el) => registerVariantInput(variant.id, el)}
                        data-testid={formatUiString('variant-image-input-{id}', {
                          id: variant.id,
                        })}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) =>
                          onVariantFilesSelected(variant.id, e.target.files)
                        }
                      />

                      {hasImage ? (
                        <img
                          src={variant.image}
                          alt={UI.variantImageAlt}
                          style={{
                            width: 72,
                            height: 72,
                            objectFit: 'cover',
                            borderRadius: 8,
                            marginTop: 8,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 72,
                            height: 72,
                            borderRadius: 8,
                            marginTop: 8,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: 0.7,
                            border: '1px dashed var(--border-color)',
                          }}
                        >
                          {UI.photoFallback}
                        </div>
                      )}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div className="form-group" style={{ flex: '1 1 200px' }}>
                          <label className="form-label">{UI.variantNameLabel}</label>
                          <input
                            className="form-input"
                            placeholder={UI.variantNamePlaceholder}
                            value={variant.name}
                            onChange={(e) =>
                              onSetProductForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((v) =>
                                  v.id === variant.id
                                    ? { ...v, name: e.target.value }
                                    : v,
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="form-group" style={{ flex: '0 1 160px' }}>
                          <label className="form-label">{UI.variantStockLabel}</label>
                          <input
                            className="form-input"
                            placeholder={UI.initialStockLabel}
                            value={variant.stock}
                            onChange={(e) =>
                              onSetProductForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((v) =>
                                  v.id === variant.id
                                    ? { ...v, stock: e.target.value }
                                    : v,
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div style={{ marginTop: '0.5rem' }}>
                        <div className="form-label">{UI.variantSizesLabel}</div>
                        <div
                          style={{
                            display: 'flex',
                            gap: '0.5rem',
                            flexWrap: 'wrap',
                            marginTop: '0.25rem',
                          }}
                        >
                          {variant.sizes.map((size) => (
                            <button
                              key={size}
                              type="button"
                              className="btn btn-secondary btn-sm"
                              aria-label={formatUiString(
                                UI.removeSizeAriaLabelTemplate,
                                { size },
                              )}
                              onClick={() => onRemoveSize(variant.id, size)}
                            >
                              {size}
                            </button>
                          ))}

                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onAddSize(variant.id)}
                          >
                            {UI.addSize}
                          </button>
                        </div>
                      </div>

                      <div style={{ marginTop: '0.75rem' }}>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onRemoveVariant(variant.id)}
                        >
                          {UI.remove}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
