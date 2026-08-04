import { render } from '@testing-library/react';
import { beforeEach, describe, it, vi } from 'vitest';
import { UI_STRINGS, formatUiString } from '@/lib/constants';

const useParams = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => useParams(),
}));

describe('product/[id] page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders product details with visible price and variants', async () => {
    useParams.mockReturnValue({ id: 'p1' });

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        product: {
          id: 'p1',
          name: 'Alpha Boot',
          description: 'Durable boot',
          unit: 'pair',
          price: 1200,
          stock: 10,
          minOrder: 2,
          image: null,
          images: [],
          category: { id: 'c1', name: 'Boots', icon: 'B' },
          variants: [{ id: 'v1', name: 'Tan', stock: 4, image: null, sizes: [] }],
        },
      }),
    })));

    const { default: ProductPage } = await import('./page');
    const { findByText } = render(<ProductPage />);

    await findByText('Alpha Boot');
    await findByText('Durable boot');
    await findByText(formatUiString(UI_STRINGS.product.stockTemplate, { count: 10 }));
    await findByText(formatUiString(UI_STRINGS.product.minOrderTemplate, { count: 2 }));
    await findByText(formatUiString(UI_STRINGS.product.unitTemplate, { unit: 'pair' }));

    const expectedPrice = formatUiString(UI_STRINGS.dashboardBuyer.products.pricePerUnitTemplate, {
      price: (1200).toLocaleString(),
      unit: 'pair',
    });
    await findByText(expectedPrice);

    await findByText('Tan');
  });

  it('renders not found when id is missing', async () => {
    useParams.mockReturnValue({});

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({}),
    })));

    const { default: ProductPage } = await import('./page');
    const { findByText } = render(<ProductPage />);

    await findByText(UI_STRINGS.product.notFound);
  });
});
