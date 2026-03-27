import React, { useRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SellerProductEditorImagesAndInfo } from './SellerProductEditorImagesAndInfo';
import { UI_STRINGS } from '@/lib/constants';
import { emptyProductForm } from './sellerProductForm';
import type { ProductForm } from './sellerProductForm';

const UI = UI_STRINGS.dashboardSeller.products;

function Harness(props: {
  uploadingImages?: boolean;
  initial?: ProductForm;
  onPickImages?: () => void;
  onImagesSelected?: (files: FileList | null) => void;
  onRemoveImage?: (url: string) => void;
  onResetSpecs?: () => void;
}) {
  const [form, setForm] = useState<ProductForm>(props.initial ?? emptyProductForm());
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <SellerProductEditorImagesAndInfo
      categories={[
        { id: 'c1', name: 'Cat 1', icon: 'x' },
        { id: 'c2', name: 'Cat 2', icon: 'y' },
      ]}
      productForm={form}
      uploadingImages={props.uploadingImages ?? false}
      imageInputRef={imageInputRef}
      onPickImages={props.onPickImages ?? (() => {})}
      onImagesSelected={props.onImagesSelected ?? (() => {})}
      onRemoveImage={props.onRemoveImage ?? (() => {})}
      onSetProductForm={(updater) => setForm((prev) => updater(prev))}
      onResetSpecs={props.onResetSpecs ?? (() => {})}
    />
  );
}

describe('SellerProductEditorImagesAndInfo', () => {
  it('updates basic info + category + description and technical spec fields', () => {
    const { getByPlaceholderText, getByRole } = render(<Harness />);

    fireEvent.change(getByPlaceholderText(UI.productNamePlaceholder), {
      target: { value: 'New name' },
    });
    fireEvent.change(getByPlaceholderText(UI.skuPlaceholder), {
      target: { value: 'SKU-9' },
    });

    fireEvent.change(getByRole('combobox') as HTMLSelectElement, {
      target: { value: 'c2' },
    });

    fireEvent.change(getByPlaceholderText(UI.descriptionPlaceholder), {
      target: { value: 'Desc' },
    });

    fireEvent.change(getByPlaceholderText(UI.materialPlaceholder), {
      target: { value: 'Leather' },
    });
    fireEvent.change(getByPlaceholderText(UI.soleTypePlaceholder), {
      target: { value: 'Rubber' },
    });
    fireEvent.change(getByPlaceholderText(UI.weightPlaceholder), {
      target: { value: '400g' },
    });
    fireEvent.change(getByPlaceholderText(UI.originPlaceholder), {
      target: { value: 'IN' },
    });

    expect((getByPlaceholderText(UI.productNamePlaceholder) as HTMLInputElement).value).toBe(
      'New name',
    );
    expect((getByPlaceholderText(UI.skuPlaceholder) as HTMLInputElement).value).toBe('SKU-9');
    expect((getByPlaceholderText(UI.descriptionPlaceholder) as HTMLTextAreaElement).value).toBe(
      'Desc',
    );
    expect((getByPlaceholderText(UI.materialPlaceholder) as HTMLInputElement).value).toBe(
      'Leather',
    );
    expect((getByPlaceholderText(UI.soleTypePlaceholder) as HTMLInputElement).value).toBe(
      'Rubber',
    );
    expect((getByPlaceholderText(UI.weightPlaceholder) as HTMLInputElement).value).toBe('400g');
    expect((getByPlaceholderText(UI.originPlaceholder) as HTMLInputElement).value).toBe('IN');
  });

  it('invokes upload, selection, remove, and respects disabled upload state', () => {
    const onPickImages = vi.fn();
    const onImagesSelected = vi.fn();
    const onRemoveImage = vi.fn();
    const onResetSpecs = vi.fn();

    const initial: ProductForm = {
      ...emptyProductForm(),
      images: ['https://example.com/1.jpg'],
    };

    const { getByText, getByTestId, getByLabelText, unmount } = render(
      <Harness
        initial={initial}
        onPickImages={onPickImages}
        onImagesSelected={onImagesSelected}
        onRemoveImage={onRemoveImage}
        onResetSpecs={onResetSpecs}
      />,
    );

    fireEvent.click(getByText(UI.upload));
    expect(onPickImages).toHaveBeenCalledTimes(1);

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(getByTestId('product-images-input'), {
      target: { files: [file] },
    });

    expect(onImagesSelected).toHaveBeenCalledTimes(1);

    fireEvent.click(getByLabelText(UI.removeImageAriaLabel));
    expect(onRemoveImage).toHaveBeenCalledWith('https://example.com/1.jpg');

    fireEvent.click(getByText(UI.reset));
    expect(onResetSpecs).toHaveBeenCalledTimes(1);

    unmount();

    const disabledView = render(
      <Harness
        initial={{ ...initial, images: ['1', '2', '3', '4', '5'] }}
        onPickImages={onPickImages}
        onImagesSelected={onImagesSelected}
        onRemoveImage={onRemoveImage}
        onResetSpecs={onResetSpecs}
      />,
    );

    const disabledUpload = disabledView.getByText(UI.upload) as HTMLButtonElement;
    expect(disabledUpload.disabled).toBe(true);
  });
});
