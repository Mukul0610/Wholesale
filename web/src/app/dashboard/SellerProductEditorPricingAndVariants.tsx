'use client';

import type React from 'react';
import { UI_STRINGS, formatUiString } from '@/lib/constants';
import type { ProductForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;
const SIZE_OPTIONS = Array.from({ length: 13 }, (_, i) => String(i + 1));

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
  } = props;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div className="flex-between mb-2">
        <h2 style={{ margin: 0 }}>{UI.step2Title}</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddVariant}
        >
          {UI.addVariation}
        </button>
      </div>

      {productForm.variants.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', opacity: 0.7 }}>
          <p style={{ margin: 0, fontSize: '1rem' }}>{UI.emptyVariations}</p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: '1rem' }}
            onClick={onAddVariant}
          >
            {UI.addVariation}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {productForm.variants.map((variant, index) => {
            const uploadingVariant = Boolean(uploadingVariantIds[variant.id]);
            const hasImage = getVariantHasImage(variant.image);

            return (
              <div key={variant.id} className="card" style={{ padding: '1.25rem' }}>
                {/* Header */}
                <div className="flex-between mb-2">
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                    {formatUiString(UI.variationTitle, { index: String(index + 1) })}
                  </h3>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onRemoveVariant(variant.id)}
                  >
                    {UI.removeVariation}
                  </button>
                </div>

                <div className="form-group mb-2">
                  <label className="form-label">Variation Name *</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Red, XL, Pack of 10"
                    value={variant.name}
                    onChange={(e) =>
                      onSetProductForm((prev) => ({
                        ...prev,
                        variants: prev.variants.map((v) =>
                          v.id === variant.id ? { ...v, name: e.target.value } : v
                        ),
                      }))
                    }
                  />
                </div>

                {/* Row 1: SKU + Target Audience */}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ flex: '1 1 200px' }}>
                    <label className="form-label">{UI.skuLabel}</label>
                    <input
                      className="form-input"
                      placeholder={UI.skuPlaceholder}
                      value={variant.sku}
                      onChange={(e) =>
                        onSetProductForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) =>
                            v.id === variant.id
                              ? { ...v, sku: e.target.value }
                              : v,
                          ),
                        }))
                      }
                    />
                  </div>

                  <div className="form-group" style={{ flex: '1 1 200px' }}>
                    <label className="form-label">{UI.targetAudienceLabel}</label>
                    <select
                      className="form-select"
                      value={variant.targetAudience}
                      onChange={(e) =>
                        onSetProductForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) =>
                            v.id === variant.id
                              ? { ...v, targetAudience: e.target.value }
                              : v,
                          ),
                        }))
                      }
                    >
                      <option value="">{UI.selectTargetAudience}</option>
                      <option value="GIRL_KIDS">{UI.audienceGirlKids}</option>
                      <option value="BOY_KIDS">{UI.audienceBoyKids}</option>
                      <option value="GIRL_ADULT">{UI.audienceGirlAdult}</option>
                      <option value="BOY_ADULT">{UI.audienceBoyAdult}</option>
                    </select>
                  </div>
                </div>

                {/* Row 2: Size Range */}
                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">{UI.sizeRangeLabel}</label>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 120px' }}>
                      <select
                        aria-label={UI.sizeStartLabel}
                        className="form-select"
                        value={variant.sizeStart}
                        onChange={(e) =>
                          onSetProductForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((v) =>
                              v.id === variant.id
                                ? { ...v, sizeStart: e.target.value }
                                : v,
                            ),
                          }))
                        }
                      >
                        <option value="">{UI.selectStartSize}</option>
                        {SIZE_OPTIONS.map((num) => (
                          <option key={`start-${num}`} value={num}>
                            {num}
                          </option>
                        ))}
                      </select>
                    </div>
                    <span style={{ fontWeight: 600, opacity: 0.7 }}>to</span>
                    <div style={{ flex: '1 1 120px' }}>
                      <select
                        aria-label={UI.sizeEndLabel}
                        className="form-select"
                        value={variant.sizeEnd}
                        onChange={(e) =>
                          onSetProductForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((v) =>
                              v.id === variant.id
                                ? { ...v, sizeEnd: e.target.value }
                                : v,
                            ),
                          }))
                        }
                      >
                        <option value="">{UI.selectEndSize}</option>
                        {SIZE_OPTIONS.map((num) => (
                          <option key={`end-${num}`} value={num}>
                            {num}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Row 3: MOQ + Packaging Type + Price */}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                  <div className="form-group" style={{ flex: '1 1 160px' }}>
                    <label className="form-label">{UI.minOrderLabel}</label>
                    <input
                      className="form-input"
                      placeholder="1"
                      value={variant.minOrder}
                      onChange={(e) =>
                        onSetProductForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) =>
                            v.id === variant.id
                              ? { ...v, minOrder: e.target.value }
                              : v,
                          ),
                        }))
                      }
                    />
                  </div>

                  <div className="form-group" style={{ flex: '1 1 140px' }}>
                    <label className="form-label">{UI.unitLabel}</label>
                    <select
                      className="form-select"
                      value={variant.unit}
                      onChange={(e) =>
                        onSetProductForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) =>
                            v.id === variant.id
                              ? { ...v, unit: e.target.value }
                              : v,
                          ),
                        }))
                      }
                    >
                      {units.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ flex: '1 1 140px' }}>
                    <label className="form-label">{UI.basePriceLabel}</label>
                    <input
                      className="form-input"
                      placeholder={UI.basePricePlaceholder}
                      value={variant.price}
                      onChange={(e) =>
                        onSetProductForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) =>
                            v.id === variant.id
                              ? { ...v, price: e.target.value }
                              : v,
                          ),
                        }))
                      }
                    />
                  </div>
                </div>

                {/* Row 4: Image (Optional) */}
                <div style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">{UI.variationImageLabel}</label>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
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
                          width: 64,
                          height: 64,
                          objectFit: 'cover',
                          borderRadius: 8,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: 0.5,
                          border: '1px dashed var(--border-color)',
                          fontSize: '0.75rem',
                        }}
                      >
                        {UI.photoFallback}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
