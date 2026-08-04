import React, { useState } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerProductEditorSection } from './SellerProductEditorSection';
import { UI_STRINGS } from '@/lib/constants';
import { emptyProductForm, emptyVariantForm } from './sellerProductForm';
import type { ProductForm } from './sellerProductForm';
import type { Category } from '@/lib/types';

type HarnessProps = {
  mode: 'new' | 'edit';
  categories: Category[];
  initial?: ProductForm;
  onError?: (text: string) => void;
};

function Harness(props: HarnessProps) {
  const [form, setForm] = useState<ProductForm>(props.initial ?? emptyProductForm());

  return (
    <SellerProductEditorSection
      mode={props.mode}
      categories={props.categories}
      saving={false}
      productForm={form}
      onSetProductForm={(updater) => setForm((prev) => updater(prev))}
      onDiscard={() => {}}
      onSave={() => {}}
      onError={props.onError ?? (() => {})}
    />
  );
}

const UI = UI_STRINGS.dashboardSeller.products;

describe('SellerProductEditorSection coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('triggers the hidden image input click when upload is allowed', () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click');

    const { getByText } = render(
      <Harness mode="new" categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]} />,
    );

    fireEvent.click(getByText(UI.upload));
    expect(clickSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
  });

  it('covers crypto fallback id branch and empty-file early returns', () => {
    Object.defineProperty(globalThis, 'crypto', {
      value: { randomUUID: () => '' },
      configurable: true,
    });

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ url: 'https://example.com/v.jpg' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    // Need to fill Step 1 and go to Step 2 to add variants
    const initial: ProductForm = {
      ...emptyProductForm(),
      name: 'Test',
      description: 'Desc',
    };

    const { getByText, getAllByText, getByTestId } = render(
      <Harness mode="new" categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]} initial={initial} />,
    );

    fireEvent.change(getByTestId('product-images-input'), { target: { files: [] } });
    expect(fetchMock).not.toHaveBeenCalled();

    // Go to step 2
    fireEvent.click(getByText(UI.nextStep));

    fireEvent.click(getAllByText(UI.addVariation)[0]);
  });

  it('clamps image uploads to 5', async () => {
    type MockUploadResponse = {
      ok: boolean;
      json: () => Promise<Record<string, unknown>>;
    };

    const fetchMock = vi.fn(async (): Promise<MockUploadResponse> => ({
      ok: true,
      json: async () => ({ url: 'https://example.com/new.jpg' }),
    }));
    vi.stubGlobal('fetch', fetchMock as unknown as typeof fetch);

    const initial = {
      ...emptyProductForm(),
      images: ['1', '2', '3', '4'],
    };

    const { getByTestId, getAllByAltText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

    const f1 = new File(['x'], '1.png', { type: 'image/png' });
    const f2 = new File(['y'], '2.png', { type: 'image/png' });
    fireEvent.change(getByTestId('product-images-input'), { target: { files: [f1, f2] } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(getAllByAltText(UI.imagePreviewAlt)).toHaveLength(5);
    });
  });

  it('uses UI.uploadError when upload error is not a string', async () => {
    type MockUploadResponse = {
      ok: boolean;
      json: () => Promise<Record<string, unknown>>;
    };

    const onError = vi.fn();

    const fetchMock = vi.fn(async (): Promise<MockUploadResponse> => ({
      ok: false,
      json: async () => ({ error: { message: 'nope' } }),
    }));
    vi.stubGlobal('fetch', fetchMock as unknown as typeof fetch);

    const { getByTestId } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onError={onError}
      />,
    );

    const badFile = new File(['z'], 'bad.png', { type: 'image/png' });
    fireEvent.change(getByTestId('product-images-input'), { target: { files: [badFile] } });

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(UI.uploadError);
    });
  });

  it('navigates between steps and covers variant picker click', async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click');

    const initial: ProductForm = {
      ...emptyProductForm(),
      name: 'Test Product',
      description: 'A description',
      variants: [
        { ...emptyVariantForm(), id: 'v1', sku: 'SKU-1', price: '100' },
        { ...emptyVariantForm(), id: 'v2', sku: 'SKU-2', price: '200' },
      ],
    };

    const { getByText, container, queryByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

    // Step 1: Next button should be enabled (name + description filled)
    fireEvent.click(getByText(UI.nextStep));

    // Now in Step 2
    expect(queryByText(UI.step2Title)).toBeTruthy();

    const variantInput = container.querySelector(
      'input[data-testid="variant-image-input-v1"]',
    ) as HTMLInputElement | null;
    expect(variantInput).toBeTruthy();

    const pickerButton = (variantInput as HTMLInputElement).parentElement?.querySelector(
      'button',
    ) as HTMLButtonElement | null;
    expect(pickerButton).toBeTruthy();
    fireEvent.click(pickerButton as HTMLButtonElement);
    expect(clickSpy).toHaveBeenCalled();

    // Back to Step 1
    fireEvent.click(getByText(UI.backStep));
    expect(queryByText(UI.basicInfoTitle)).toBeTruthy();

    clickSpy.mockRestore();
  });

  it('next button is disabled when required fields are empty', () => {
    const { getByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
      />,
    );

    const nextBtn = getByText(UI.nextStep) as HTMLButtonElement;
    expect(nextBtn.disabled).toBe(true);
  });
});
