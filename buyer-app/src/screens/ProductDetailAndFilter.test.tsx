import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockedFunction } from 'vitest';
import { BrowseScreen, ProductDetailScreen } from './MainScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, UI_STRINGS } from '../constants';

const BUYER_MAIN_UI = UI_STRINGS.main;

vi.mock('react-native', async () => {
  const actual = await vi.importActual('react-native-web');
  const actualTyped = actual as Record<string, unknown> & {
    Platform: Record<string, unknown>;
  };
  return {
    ...actualTyped,
    Alert: { alert: vi.fn() },
    Platform: { ...actualTyped.Platform, OS: 'web' },
  };
});

vi.mock('../api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    multiRemove: vi.fn(),
  },
}));

describe('buyer variations, pricing filter, and carton modal', () => {
  const navigation = {
    navigate: vi.fn(),
    replace: vi.fn(),
    goBack: vi.fn(),
    addListener: vi.fn(() => vi.fn()),
  };

  const variantA = {
    id: 'v1',
    name: 'Classic Black',
    price: 250,
    minOrder: 6,
    unit: 'pair',
    sizes: ['7', '8', '9'],
  };

  const variantB = {
    id: 'v2',
    name: 'Tan Edition',
    price: 300,
    minOrder: 12,
    unit: 'pair',
    sizeStart: '8',
    sizeEnd: '11',
  };

  const simpleProduct = {
    id: 'p1',
    name: 'Rice',
    description: 'Basmati',
    price: 120,
    minOrder: 2,
    unit: 'kg',
    stock: 0,
    image: null,
    category: { id: 'c1', name: 'Grains', icon: '🌾' },
    seller: { id: 's1', name: 'Seller A' },
  };

  const productWithVariants = {
    id: 'p3',
    name: 'Leather Boot',
    description: 'Wholesale leather boot',
    price: 999,
    minOrder: 4,
    unit: 'pair',
    stock: 0,
    image: null,
    category: { id: 'c1', name: 'Footwear', icon: '👞' },
    seller: { id: 's1', name: 'Seller A' },
    variants: [variantA, variantB],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/products')) {
        return Promise.resolve({ products: [simpleProduct, productWithVariants] });
      }
      if (url === '/api/categories') return Promise.resolve({ categories: [] });
      return Promise.resolve({});
    });
  });

  it('never shows out-of-stock, displays first variation price on top, and filters by effective price', async () => {
    const { findByText, queryByText, getByTestId } = render(<BrowseScreen navigation={navigation} />);

    await findByText('Leather Boot');
    expect(queryByText(/out of stock/i)).toBeNull();
    expect(getByTestId('product-top-price-p3').textContent).toContain('250');

    fireEvent.click(getByTestId('card-variant-p3-v2'));
    expect(navigation.navigate).toHaveBeenCalledWith('ProductDetail', {
      product: productWithVariants,
      selectedVariantId: 'v2',
    });

    fireEvent.change(getByTestId('price-filter-min'), { target: { value: '200' } });
    fireEvent.change(getByTestId('price-filter-max'), { target: { value: '300' } });

    await waitFor(() => {
      expect(queryByText('Leather Boot')).not.toBeNull();
      expect(queryByText('Rice')).toBeNull();
    });
  });

  it('enforces natural number carton input in AddToCartModal', async () => {
    const { findByText, getAllByText, getByTestId } = render(<BrowseScreen navigation={navigation} />);

    await findByText('Rice');
    fireEvent.click(getAllByText(BUYER_MAIN_UI.browse.addToCart)[0]);

    fireEvent.change(getByTestId('carton-quantity-input'), { target: { value: '0' } });
    fireEvent.click(getByTestId('confirm-add-to-cart'));

    await findByText(BUYER_MAIN_UI.addToCartModal.naturalNumberError);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('allows clicking variations on ProductDetailScreen to update top price and add cartons with remarks', async () => {
    const { getByTestId, findByText } = render(
      <ProductDetailScreen
        navigation={navigation}
        route={{ params: { product: productWithVariants } }}
      />,
    );

    await findByText('Leather Boot');
    expect(getByTestId('detail-top-price').textContent).toContain('250');

    fireEvent.click(getByTestId('variation-option-v2'));
    expect(getByTestId('detail-top-price').textContent).toContain('300');

    fireEvent.click(getByTestId('detail-add-to-cart'));
    fireEvent.change(getByTestId('carton-quantity-input'), { target: { value: '2' } });
    fireEvent.change(getByTestId('cart-remarks-input'), { target: { value: 'Box pack' } });
    fireEvent.click(getByTestId('confirm-add-to-cart'));

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([
          {
            product: productWithVariants,
            variant: variantB,
            cartons: 2,
            minOrder: 12,
            unitPrice: 300,
            quantity: 24,
            remarks: 'Box pack',
          },
        ]),
      );
    });
  });
});
