import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';

const useParams = vi.fn();
const useSearchParams = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => useParams(),
  useSearchParams: () => useSearchParams(),
}));

describe('store/[slug] page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('calls store API with token and renders prices', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: (key: string) => (key === 'token' ? 't1' : null) });

    const fetchMock = vi.fn(async (_url: string) => ({
      ok: true,
      json: async () => ({
        store: {
          sellerId: 's1',
          sellerName: 'Seller',
          slug: 'new-rai',
          displayName: 'New Rai',
          description: null,
          logoUrl: null,
          bannerUrl: null,
          storePublic: false,
        },
        products: [
          {
            id: 'p1',
            name: 'P1',
            unit: 'piece',
            price: 10,
          },
          {
            id: 'p2',
            name: 'P2',
            unit: 'piece',
            price: 0,
          },
        ],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText('P1');
    await findByText('P2');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/stores/new-rai?token=t1');
    });
  });

  it('shows storeNotFound when slug is missing', async () => {
    useParams.mockReturnValue({});
    useSearchParams.mockReturnValue({ get: () => null });

    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText(UI_STRINGS.storefront.storeNotFound);
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it('renders API error message when fetch response is not ok', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    const fetchMock = vi.fn(async () => ({
      ok: false,
      json: async () => ({ error: 'load failed' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText('load failed');
  });

  it('renders fallback error when response body is invalid', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText(UI_STRINGS.storefront.fallbackLoadError);
  });

  it('renders store description and visible price template', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        store: {
          sellerId: 's1',
          sellerName: 'Seller',
          slug: 'new-rai',
          displayName: null,
          description: 'desc',
          logoUrl: null,
          bannerUrl: null,
          storePublic: false,
        },
        products: [{ id: 'p1', name: 'P1', unit: 'piece', price: 10 }],
      }),
    })));

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText('desc');
    await findByText(/10/);
  });

  it('renders fallback error when fetch throws', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    const fetchMock = vi.fn(async () => {
      throw new Error('network');
    });
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    const { findByText } = render(<StorefrontPage />);

    await findByText(UI_STRINGS.storefront.fallbackLoadError);
  });

  it('renders product image from images fallback and icon fallback', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        store: {
          sellerId: 's1',
          sellerName: 'Seller',
          slug: 'new-rai',
          displayName: 'New Rai',
          description: null,
          logoUrl: null,
          bannerUrl: null,
          storePublic: true,
        },
        products: [
          {
            id: 'p1',
            name: 'Gallery Product',
            unit: 'piece',
            price: 10,
            image: '',
            images: ['/gallery.png'],
            category: { id: 'c1', name: 'Cat', icon: '🥾' },
          },
          {
            id: 'p2',
            name: 'Icon Product',
            unit: 'piece',
            price: 10,
            image: null,
            images: [],
            category: { id: 'c2', name: 'Cat 2', icon: '🥾' },
          },
        ],
      }),
    })));

    const { default: StorefrontPage } = await import('./page');
    const { findByAltText, findByText } = render(<StorefrontPage />);

    await findByAltText('Gallery Product');
    await findByText('🥾');
  });

  it('omits token query when token is whitespace', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: (key: string) => (key === 'token' ? '   ' : null) });

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        store: {
          sellerId: 's1',
          sellerName: 'Seller',
          slug: 'new-rai',
          displayName: 'New Rai',
          description: null,
          logoUrl: null,
          bannerUrl: null,
          storePublic: true,
        },
        products: [],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { default: StorefrontPage } = await import('./page');
    render(<StorefrontPage />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/stores/new-rai');
    });
  });

  it('filters and sorts storefront products', async () => {
    useParams.mockReturnValue({ slug: 'new-rai' });
    useSearchParams.mockReturnValue({ get: () => null });

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        store: {
          sellerId: 's1',
          sellerName: 'Seller',
          slug: 'new-rai',
          displayName: 'New Rai',
          description: null,
          logoUrl: null,
          bannerUrl: null,
          storePublic: true,
        },
        products: [
          {
            id: 'p1',
            name: 'Alpha Boot',
            unit: 'pair',
            price: 10,
            stock: 5,
            category: { id: 'c1', name: 'Boots' },
            variants: [{ targetAudience: 'BOY_ADULT', sizes: [], sizeStart: '6', sizeEnd: '10' }],
          },
          {
            id: 'p2',
            name: 'Beta Boot',
            unit: 'pair',
            price: 12,
            stock: 2,
            category: { id: 'c1', name: 'Boots' },
            variants: [{ targetAudience: 'BOY_ADULT', sizes: [], sizeStart: '7', sizeEnd: '9' }],
          },
          {
            id: 'p3',
            name: 'Zeta Sandal',
            unit: 'pair',
            price: 8,
            stock: 9,
            category: { id: 'c2', name: 'Sandals' },
            variants: [{ targetAudience: 'GIRL_KIDS', sizes: [], sizeStart: '1', sizeEnd: '3' }],
          },
        ],
      }),
    })));

    const { default: StorefrontPage } = await import('./page');
    const { container, findByText, getByLabelText, queryByText } = render(<StorefrontPage />);

    await findByText('Alpha Boot');

    await findByText('Alpha Boot');

    fireEvent.change(getByLabelText('Target Audience'), { target: { value: 'BOY_ADULT' } });
    await findByText('Alpha Boot');
    expect(queryByText('Zeta Sandal')).toBeNull();

    fireEvent.change(getByLabelText('Size Range'), { target: { value: '6 - 10' } });
    await findByText('Alpha Boot');
    expect(queryByText('Beta Boot')).toBeNull();

    fireEvent.change(getByLabelText('Target Audience'), { target: { value: 'all' } });
    fireEvent.change(getByLabelText('Size Range'), { target: { value: 'all' } });

    // Default sort is priceAsc
    const names = Array.from(container.querySelectorAll('.product-card-name')).map((node) => node.textContent);
    expect(names).toEqual(['Zeta Sandal', 'Alpha Boot', 'Beta Boot']);

    fireEvent.change(getByLabelText(UI_STRINGS.storefront.sortLabel), { target: { value: 'name-desc' } });
    const namesDesc = Array.from(container.querySelectorAll('.product-card-name')).map((node) => node.textContent);
    expect(namesDesc).toEqual(['Zeta Sandal', 'Beta Boot', 'Alpha Boot']);

    fireEvent.change(getByLabelText('Target Audience'), { target: { value: 'BOY_ADULT' } });
    fireEvent.change(getByLabelText('Size Range'), { target: { value: '1 - 3' } });
    await findByText(UI_STRINGS.storefront.noProducts);
  });
});
