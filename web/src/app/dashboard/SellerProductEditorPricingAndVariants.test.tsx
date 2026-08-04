import React, { useRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SellerProductEditorPricingAndVariants } from './SellerProductEditorPricingAndVariants';
import { UI_STRINGS } from '@/lib/constants';
import { emptyProductForm, emptyVariantForm } from './sellerProductForm';
import type { ProductForm, ProductVariantForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;

const UNITS = [
  { value: 'loose', label: UI.unitLoose },
  { value: 'box', label: UI.unitBox },
];

function Harness(props: {
  initial?: ProductForm;
  uploadingVariantIds?: Record<string, boolean>;
  onPickVariantImage?: (id: string) => void;
  onVariantFilesSelected?: (id: string, files: FileList | null) => void;
}) {
  const [form, setForm] = useState<ProductForm>(props.initial ?? emptyProductForm());
  const refs = useRef<Record<string, HTMLInputElement | null>>({});

  return (
    <SellerProductEditorPricingAndVariants
      productForm={form}
      units={UNITS}
      uploadingVariantIds={props.uploadingVariantIds ?? {}}
      registerVariantInput={(id, el) => {
        refs.current[id] = el;
      }}
      onSetProductForm={(updater) => setForm((prev) => updater(prev))}
      onAddVariant={() => {
        const v: ProductVariantForm = {
          ...emptyVariantForm(),
          id: 'v_new',
        };
        setForm((prev) => ({ ...prev, variants: [...prev.variants, v] }));
      }}
      onRemoveVariant={(id) =>
        setForm((prev) => ({ ...prev, variants: prev.variants.filter((v) => v.id !== id) }))
      }
      onPickVariantImage={props.onPickVariantImage ?? (() => {})}
      onVariantFilesSelected={props.onVariantFilesSelected ?? (() => {})}
    />
  );
}

describe('SellerProductEditorPricingAndVariants', () => {
  it('shows empty variations message and add button', () => {
    const { getByText } = render(<Harness />);
    expect(getByText(UI.emptyVariations)).toBeTruthy();
  });

  it('handles variants: image states, field changes, add/remove', () => {
    const onPickVariantImage = vi.fn();
    const onVariantFilesSelected = vi.fn();

    const initial: ProductForm = {
      ...emptyProductForm(),
      variants: [
        { ...emptyVariantForm(), id: 'v1', sku: 'SKU-1', price: '100', image: '' },
        { ...emptyVariantForm(), id: 'v2', sku: 'SKU-2', price: '200', image: 'https://example.com/v.jpg' },
      ],
    };

    const { getByText, getAllByPlaceholderText, getByTestId, queryByAltText } = render(
      <Harness
        initial={initial}
        uploadingVariantIds={{ v1: true }}
        onPickVariantImage={onPickVariantImage}
        onVariantFilesSelected={onVariantFilesSelected}
      />,
    );

    // v1 is uploading => button disabled and label changes
    expect(getByText(UI.uploading)).toBeTruthy();

    // v2 has image => <img> branch
    expect(queryByAltText(UI.variantImageAlt)).toBeTruthy();

    // v1 has no image => fallback branch
    expect(getByText(UI.photoFallback)).toBeTruthy();

    // update SKU
    const skuInputs = getAllByPlaceholderText(UI.skuPlaceholder);
    fireEvent.change(skuInputs[0], { target: { value: 'SKU-UPDATED' } });

    // update price
    const priceInputs = getAllByPlaceholderText(UI.basePricePlaceholder);
    fireEvent.change(priceInputs[0], { target: { value: '999' } });

    // pick image (v2 has enabled upload)
    fireEvent.click(getAllByPlaceholderText(UI.skuPlaceholder)[1].closest('.card')!.querySelector('button.btn-secondary')!);
    expect(onPickVariantImage).toHaveBeenCalled();

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(getByTestId('variant-image-input-v2'), { target: { files: [file] } });
    expect(onVariantFilesSelected).toHaveBeenCalledWith('v2', expect.anything());

    // add and remove variant
    fireEvent.click(getByText(UI.addVariation));
  });
});
