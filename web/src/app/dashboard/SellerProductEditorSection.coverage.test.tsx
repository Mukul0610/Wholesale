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

    const { getByText, getByTestId, container } = render(
      <Harness mode="new" categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]} />,
    );

    fireEvent.change(getByTestId('product-images-input'), { target: { files: [] } });
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(getByText(UI.addArticle));
    const input = container.querySelector(
      'input[data-testid^="variant-image-input-tmp_"]',
    ) as HTMLInputElement | null;
    expect(input).toBeTruthy();

    fireEvent.change(input as HTMLInputElement, { target: { files: [] } });
    expect(fetchMock).not.toHaveBeenCalled();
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

  it('covers variant picker click and remove-size keeps other variants unchanged', async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click');

    const initial: ProductForm = {
      ...emptyProductForm(),
      variants: [
        { id: 'v1', name: 'A', stock: '1', image: '', sizes: ['42'] },
        { id: 'v2', name: 'B', stock: '1', image: '', sizes: ['43'] },
      ],
    };

    const { getByText, container, queryByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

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

    expect(getByText('42')).toBeTruthy();
    expect(getByText('43')).toBeTruthy();
    fireEvent.click(getByText('42'));

    await waitFor(() => {
      expect(queryByText('42')).toBeNull();
      expect(getByText('43')).toBeTruthy();
    });

    clickSpy.mockRestore();
  });

  it('covers add-size else branch and remove-variant handler', async () => {
    vi.stubGlobal('prompt', vi.fn().mockReturnValue('44'));

    const initial: ProductForm = {
      ...emptyProductForm(),
      variants: [
        { id: 'v1', name: 'A', stock: '1', image: '', sizes: [] },
        { id: 'v2', name: 'B', stock: '1', image: '', sizes: [] },
      ],
    };

    const { container, getAllByText, getByText } = render(
      <Harness
        mode="new"
        categories={[{ id: 'c1', name: 'Cat', icon: 'x' }]}
        initial={initial}
      />,
    );

    const inputsBefore = container.querySelectorAll(
      'input[data-testid^="variant-image-input-"]',
    );
    expect(inputsBefore.length).toBe(2);

    fireEvent.click(getAllByText(UI.addSize)[0]);
    await waitFor(() => {
      expect(getByText('44')).toBeTruthy();
    });

    fireEvent.click(getAllByText(UI.remove)[1]);
    await waitFor(() => {
      const inputsAfter = container.querySelectorAll(
        'input[data-testid^="variant-image-input-"]',
      );
      expect(inputsAfter.length).toBe(1);
    });
  });
});
