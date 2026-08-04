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
  saving?: boolean;
  onDiscard?: () => void;
  onSave?: () => void;
  onError?: (text: string) => void;
};

function Harness(props: HarnessProps) {
  const [form, setForm] = useState<ProductForm>(props.initial ?? emptyProductForm());

  return (
    <SellerProductEditorSection
      mode={props.mode}
      categories={props.categories}
      saving={props.saving ?? false}
      productForm={form}
      onSetProductForm={(updater) => setForm((prev) => updater(prev))}
      onDiscard={props.onDiscard ?? (() => {})}
      onSave={props.onSave ?? (() => {})}
      onError={props.onError ?? (() => {})}
    />
  );
}

const UI = UI_STRINGS.dashboardSeller.products;

describe('SellerProductEditorSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders new/edit titles and supports discard', async () => {
    const onDiscard = vi.fn();

    const newView = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onDiscard={onDiscard}
      />,
    );

    expect(newView.getByText(UI_STRINGS.dashboardSeller.header.addNewProduct)).toBeTruthy();

    fireEvent.click(newView.getByText(UI.discard));
    expect(onDiscard).toHaveBeenCalled();

    newView.unmount();

    const editView = render(
      <Harness
        mode="edit"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
      />,
    );

    expect(editView.getByText(UI_STRINGS.dashboardSeller.header.editProduct)).toBeTruthy();
  });

  it('step 1: updates basic fields and navigates to step 2', async () => {
    const initial: ProductForm = {
      ...emptyProductForm(),
      name: 'Test',
      description: 'Desc',
    };

    const { getByPlaceholderText, getByText, queryByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

    fireEvent.change(getByPlaceholderText(UI.materialPlaceholder), { target: { value: 'Leather' } });

    // Next is enabled since name and description are filled
    fireEvent.click(getByText(UI.nextStep));

    // Step 2 content should be visible
    expect(queryByText(UI.step2Title)).toBeTruthy();
  });

  it('uploads product images, shows previews, and removes an image', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ url: 'https://example.com/p1.jpg' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { getByTestId, findByAltText, getByLabelText, queryByAltText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
      />,
    );

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(getByTestId('product-images-input'), { target: { files: [file] } });

    expect(await findByAltText(UI.imagePreviewAlt)).toBeTruthy();

    fireEvent.click(getByLabelText(UI.removeImageAriaLabel));

    await waitFor(() => {
      expect(queryByAltText(UI.imagePreviewAlt)).toBeNull();
    });
  });

  it('handles upload failures and variant image uploads', async () => {
    const onError = vi.fn();

    type MockUploadResponse = {
      ok: boolean;
      json: () => Promise<Record<string, unknown>>;
    };

    const fetchMock = vi.fn(async (): Promise<MockUploadResponse> => ({
      ok: false,
      json: async () => ({ error: 'upload failed' }),
    }));
    vi.stubGlobal('fetch', fetchMock as unknown as typeof fetch);

    const initial: ProductForm = {
      ...emptyProductForm(),
      name: 'Test',
      description: 'Desc',
    };

    const { getByTestId, getByText, getAllByText, container } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onError={onError}
        initial={initial}
      />,
    );

    const badFile = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(getByTestId('product-images-input'), { target: { files: [badFile] } });

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith('upload failed');
    });

    fetchMock.mockImplementationOnce(async (): Promise<MockUploadResponse> => ({
      ok: true,
      json: async () => ({ url: 'https://example.com/v1.jpg' }),
    }));

    // Go to Step 2 and add a variant
    fireEvent.click(getByText(UI.nextStep));
    fireEvent.click(getAllByText(UI.addVariation)[0]);

    const input = container.querySelector('input[data-testid^="variant-image-input-"]') as HTMLInputElement | null;
    expect(input).toBeTruthy();

    fireEvent.change(input as HTMLInputElement, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(container.querySelector(`img[alt="${UI.variantImageAlt}"]`)).toBeTruthy();
    });
  });

  it('covers UUID branch + missing-url error branch', async () => {
    Object.defineProperty(globalThis, 'crypto', {
      value: { randomUUID: () => 'fixed-id' },
      configurable: true,
    });

    const onError = vi.fn();

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const initial: ProductForm = {
      ...emptyProductForm(),
      name: 'Test',
      description: 'Desc',
    };

    const { getByText, getAllByText, container } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onError={onError}
        initial={initial}
      />,
    );

    // Go to Step 2
    fireEvent.click(getByText(UI.nextStep));
    fireEvent.click(getAllByText(UI.addVariation)[0]);

    const input = container.querySelector('input[data-testid="variant-image-input-fixed-id"]') as HTMLInputElement | null;
    expect(input).toBeTruthy();

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(input as HTMLInputElement, { target: { files: [file] } });

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(UI.uploadError);
    });
  });

  it('does not trigger image picker when already at max images', () => {
    const initial = {
      ...emptyProductForm(),
      images: ['1', '2', '3', '4', '5'],
    };

    const { getByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

    // Disabled upload button implies the early-return path is taken.
    const uploadButton = getByText(UI.upload) as HTMLButtonElement;
    expect(uploadButton.disabled).toBe(true);
    fireEvent.click(uploadButton);
  });
});
