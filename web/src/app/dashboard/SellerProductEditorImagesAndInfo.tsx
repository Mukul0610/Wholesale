'use client';

import type React from 'react';
import { UI_STRINGS } from '@/lib/constants';
import type { Category } from '@/lib/types';
import type { ProductForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;

export function SellerProductEditorImagesAndInfo(props: {
  categories?: Category[];
  productForm: ProductForm;
  uploadingImages: boolean;
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  onPickImages: () => void;
  onImagesSelected: (files: FileList | null) => void;
  onRemoveImage: (url: string) => void;
  onSetProductForm: (updater: (prev: ProductForm) => ProductForm) => void;
}): React.JSX.Element {
  const {
    productForm,
    uploadingImages,
    imageInputRef,
    onPickImages,
    onImagesSelected,
    onRemoveImage,
    onSetProductForm,
  } = props;

  const canUploadMoreImages = productForm.images.length < 5 && !uploadingImages;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* Product Images */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div className="flex-between mb-2">
          <h2>{UI.imagesTitle}</h2>
          <div style={{ opacity: 0.7, fontSize: '0.85rem' }}>{UI.imagesSub}</div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onPickImages}
            disabled={!canUploadMoreImages}
          >
            {uploadingImages ? UI.uploading : UI.upload}
          </button>

          <input
            ref={imageInputRef}
            data-testid="product-images-input"
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => onImagesSelected(e.target.files)}
          />

          {productForm.images.map((url) => (
            <div key={url} style={{ position: 'relative' }}>
              <img
                src={url}
                alt={UI.imagePreviewAlt}
                style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 8 }}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                aria-label={UI.removeImageAriaLabel}
                style={{ position: 'absolute', top: 6, right: 6 }}
                onClick={() => onRemoveImage(url)}
              >
                {UI.remove}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Basic Information */}
      <div className="card" style={{ padding: '1.25rem', marginTop: '1rem' }}>
        <h2>{UI.basicInfoTitle}</h2>

        <div className="form-group">
          <label className="form-label">{UI.productNameLabel}</label>
          <input
            className="form-input"
            placeholder={UI.productNamePlaceholder}
            value={productForm.name}
            onChange={(e) =>
              onSetProductForm((prev) => ({ ...prev, name: e.target.value }))
            }
          />
        </div>

        <div className="form-group" style={{ marginTop: '0.75rem' }}>
          <label className="form-label">{UI.descriptionLabel}</label>
          <textarea
            className="form-input"
            placeholder={UI.descriptionPlaceholder}
            value={productForm.description}
            onChange={(e) =>
              onSetProductForm((prev) => ({ ...prev, description: e.target.value }))
            }
            rows={4}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          <div className="form-group" style={{ flex: '1 1 220px' }}>
            <label className="form-label">{UI.materialLabel}</label>
            <input
              className="form-input"
              placeholder={UI.materialPlaceholder}
              value={productForm.material}
              onChange={(e) =>
                onSetProductForm((prev) => ({ ...prev, material: e.target.value }))
              }
            />
          </div>
          <div className="form-group" style={{ flex: '1 1 220px' }}>
            <label className="form-label">{UI.soleTypeLabel}</label>
            <input
              className="form-input"
              placeholder={UI.soleTypePlaceholder}
              value={productForm.soleType}
              onChange={(e) =>
                onSetProductForm((prev) => ({ ...prev, soleType: e.target.value }))
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
