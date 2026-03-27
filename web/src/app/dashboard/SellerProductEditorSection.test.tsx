import React, { useState } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellerProductEditorSection } from './SellerProductEditorSection';
import { UI_STRINGS } from '@/lib/constants';
import { emptyProductForm } from './sellerProductForm';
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

  it('renders new/edit titles and supports discard/save', async () => {
    const onDiscard = vi.fn();
    const onSave = vi.fn();

    const newView = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onDiscard={onDiscard}
        onSave={onSave}
      />,
    );

    expect(newView.getByText(UI_STRINGS.dashboardSeller.header.addNewProduct)).toBeTruthy();

    fireEvent.click(newView.getByText(UI.discard));
    fireEvent.click(newView.getByText(UI.saveAndPublish));

    expect(onDiscard).toHaveBeenCalled();
    expect(onSave).toHaveBeenCalled();

    newView.unmount();

    const editView = render(
      <Harness
        mode="edit"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
      />,
    );

    expect(editView.getByText(UI_STRINGS.dashboardSeller.header.editProduct)).toBeTruthy();
  });

  it('updates basic fields, resets specs, adds/removes sizes', async () => {
    const promptSpy = vi.fn()
      .mockReturnValueOnce('')
      .mockReturnValueOnce('42');
    vi.stubGlobal('prompt', promptSpy);

    const { getByPlaceholderText, getByText, queryByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
      />,
    );

    fireEvent.change(getByPlaceholderText(UI.productNamePlaceholder), { target: { value: 'P' } });
    fireEvent.change(getByPlaceholderText(UI.skuPlaceholder), { target: { value: 'S' } });
    fireEvent.change(getByPlaceholderText(UI.descriptionPlaceholder), { target: { value: 'D' } });

    fireEvent.change(getByPlaceholderText(UI.materialPlaceholder), { target: { value: 'Leather' } });
    fireEvent.click(getByText(UI.reset));
    expect((getByPlaceholderText(UI.materialPlaceholder) as HTMLInputElement).value).toBe('');

    fireEvent.click(getByText(UI.addArticle));

    fireEvent.click(getByText(UI.addSize));
    fireEvent.click(getByText(UI.addSize));

    await waitFor(() => {
      expect(getByText('42')).toBeTruthy();
    });

    fireEvent.click(getByText('42'));
    expect(queryByText('42')).toBeNull();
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

    const { getByTestId, getByText, container } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onError={onError}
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

    fireEvent.click(getByText(UI.addArticle));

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

    const { getByText, container } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        onError={onError}
      />,
    );

    fireEvent.click(getByText(UI.addArticle));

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
