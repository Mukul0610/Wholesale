import React, { useRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SellerProductEditorPricingAndVariants } from './SellerProductEditorPricingAndVariants';
import { UI_STRINGS } from '@/lib/constants';
import { emptyProductForm } from './sellerProductForm';
import type { ProductForm, ProductVariantForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;

const UNITS = [
  { value: 'pairs', label: UI.unitPairs },
  { value: 'piece', label: UI.unitPiece },
  { value: 'kg', label: UI.unitKg },
  { value: 'box', label: UI.unitBox },
  { value: 'pack', label: UI.unitPack },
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
          id: 'v_new',
          name: '',
          stock: '0',
          image: '',
          sizes: [],
        };
        setForm((prev) => ({ ...prev, variants: [...prev.variants, v] }));
      }}
      onRemoveVariant={(id) =>
        setForm((prev) => ({ ...prev, variants: prev.variants.filter((v) => v.id !== id) }))
      }
      onPickVariantImage={props.onPickVariantImage ?? (() => {})}
      onVariantFilesSelected={props.onVariantFilesSelected ?? (() => {})}
      onAddSize={(variantId) =>
        setForm((prev) => ({
          ...prev,
          variants: prev.variants.map((v) =>
            v.id === variantId ? { ...v, sizes: [...v.sizes, '42'] } : v,
          ),
        }))
      }
      onRemoveSize={(variantId, size) =>
        setForm((prev) => ({
          ...prev,
          variants: prev.variants.map((v) =>
            v.id === variantId ? { ...v, sizes: v.sizes.filter((s) => s !== size) } : v,
          ),
        }))
      }
    />
  );
}

describe('SellerProductEditorPricingAndVariants', () => {
  it('updates pricing fields and shows empty variants copy', () => {
    const { getByText, getByPlaceholderText } = render(<Harness />);

    expect(getByText(UI.emptyVariants)).toBeTruthy();

    fireEvent.change(getByPlaceholderText(UI.minOrderLabel), {
      target: { value: '10' },
    });

    fireEvent.change(getByText(UI.unitLabel).closest('div')?.querySelector('select') as HTMLSelectElement, {
      target: { value: 'pairs' },
    });

    fireEvent.change(getByPlaceholderText(UI.basePricePlaceholder), {
      target: { value: '100' },
    });

    fireEvent.change(getByPlaceholderText(UI.profitCashPlaceholder), {
      target: { value: '20' },
    });

    fireEvent.change(getByPlaceholderText(UI.profitBorrowPlaceholder), {
      target: { value: '30' },
    });

    expect((getByPlaceholderText(UI.minOrderLabel) as HTMLInputElement).value).toBe('10');
    expect((getByPlaceholderText(UI.basePricePlaceholder) as HTMLInputElement).value).toBe('100');
    expect((getByPlaceholderText(UI.profitCashPlaceholder) as HTMLInputElement).value).toBe('20');
    expect((getByPlaceholderText(UI.profitBorrowPlaceholder) as HTMLInputElement).value).toBe('30');
  });

  it('handles variants: image states, name/stock change, sizes, add/remove, and upload click', () => {
    const onPickVariantImage = vi.fn();
    const onVariantFilesSelected = vi.fn();

    const initial: ProductForm = {
      ...emptyProductForm(),
      variants: [
        { id: 'v1', name: 'Black', stock: '5', image: '', sizes: ['42'] },
        { id: 'v2', name: 'White', stock: '0', image: 'https://example.com/v.jpg', sizes: [] },
      ],
    };

    const { getByText, getAllByText, getAllByPlaceholderText, getByTestId, queryByAltText, queryByText } = render(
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

    // sizes: remove existing size
    fireEvent.click(getByText('42'));
    expect(queryByText('42')).toBeNull();
    expect(getAllByText(UI.addSize).length).toBe(2);

    // add size
    fireEvent.click(getAllByText(UI.addSize)[0]);
    expect(getByText('42')).toBeTruthy();

    // update name/stock
    const nameInputs = getAllByPlaceholderText(UI.variantNamePlaceholder);
    fireEvent.change(nameInputs[0], { target: { value: 'Updated' } });

    const stockInputs = getAllByPlaceholderText(UI.initialStockLabel);
    fireEvent.change(stockInputs[0], { target: { value: '9' } });

    // pick image (v2 has enabled upload)
    fireEvent.click(getAllByText(UI.upload)[0]);
    expect(onPickVariantImage).toHaveBeenCalled();

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(getByTestId('variant-image-input-v2'), { target: { files: [file] } });
    expect(onVariantFilesSelected).toHaveBeenCalledWith('v2', expect.anything());

    // add and remove variant
    fireEvent.click(getByText(UI.addArticle));
    fireEvent.click(getAllByText(UI.remove)[0]);
  });
});
