import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockedFunction } from 'vitest';
import { BrowseScreen, CartScreen, OrdersScreen, ProfileScreen } from './MainScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_ENDPOINTS, STORAGE_KEYS, UI_STRINGS, formatUiString } from '../constants';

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

describe('buyer MainScreens', () => {
  const navigation = {
    navigate: vi.fn(),
    replace: vi.fn(),
    goBack: vi.fn(),
    addListener: vi.fn(() => vi.fn()),
  };

  const product = {
    id: 'p1',
    name: 'Rice',
    description: 'Basmati',
    price: 120,
    minOrder: 2,
    unit: 'kg',
    stock: 10,
    image: null,
    category: { id: 'c1', name: 'Grains', icon: '🌾' },
    seller: { id: 's1', name: 'Seller A' },
  };

  const product2 = {
    ...product,
    id: 'p2',
    name: 'Dal',
    minOrder: 1,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/products')) return Promise.resolve({ products: [product] });
      if (url === '/api/categories') return Promise.resolve({ categories: [{ id: 'c1', name: 'Grains', icon: '🌾' }] });
      if (url === '/api/orders') {
        return Promise.resolve({
          orders: [
            {
              id: 'o1',
              status: 'PENDING',
              total: 240,
              createdAt: '2026-03-17T00:00:00.000Z',
              items: [{ id: 'oi1', quantity: 2, price: 120, product }],
            },
          ],
        });
      }
      return Promise.resolve({});
    });
  });

  it('loads browse data and adds item to cart via carton modal with remarks', async () => {
    const { findByText, getByText, getByTestId } = render(<BrowseScreen navigation={navigation} />);

    await findByText('Rice');
    fireEvent.click(getByText(BUYER_MAIN_UI.browse.addToCart));

    const cartonInput = getByTestId('carton-quantity-input');
    fireEvent.change(cartonInput, { target: { value: '3' } });

    const remarksInput = getByTestId('cart-remarks-input');
    fireEvent.change(remarksInput, { target: { value: 'Urgent packing' } });

    fireEvent.click(getByTestId('confirm-add-to-cart'));

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([
          {
            product,
            variant: null,
            cartons: 3,
            minOrder: 2,
            unitPrice: 120,
            quantity: 6,
            remarks: 'Urgent packing',
          },
        ]),
      );
      expect(Alert.alert).toHaveBeenCalledWith(
        BUYER_MAIN_UI.browse.cartAddedTitle,
        formatUiString(BUYER_MAIN_UI.browse.cartAddedTemplate, {
          name: 'Rice',
          quantity: 6,
          unit: 'kg',
        }),
      );
    });

    fireEvent.click(getByText('Rice'));
    expect(navigation.navigate).toHaveBeenCalledWith('ProductDetail', { product });

    fireEvent.click(getByText('🌾 Grains'));
    fireEvent.click(getByText(BUYER_MAIN_UI.browse.allCategory));

    fireEvent.click(getByText('🛒'));
    expect(navigation.navigate).toHaveBeenCalledWith('Cart');
  });

  it('shows error when product fetch fails', async () => {
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/products')) return Promise.reject(new Error('Network error'));
      if (url === '/api/categories') return Promise.resolve({ categories: [] });
      return Promise.resolve({});
    });

    render(<BrowseScreen navigation={navigation} />);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Network error');
    });
  });

  it('renders locked pricing state in browse list', async () => {
    const lockedProduct = { ...product, priceVisible: false };
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/products')) return Promise.resolve({ products: [lockedProduct] });
      if (url === '/api/categories') return Promise.resolve({ categories: [{ id: 'c1', name: 'Grains', icon: '🌾' }] });
      return Promise.resolve({});
    });

    const { findByText, getByText } = render(<BrowseScreen navigation={navigation} />);

    await findByText(BUYER_MAIN_UI.browse.priceLocked);
    fireEvent.click(getByText(BUYER_MAIN_UI.browse.requestAccess));

    await waitFor(() => {
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });
  });

  it('shows empty state when no products are returned', async () => {
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/products')) return Promise.resolve({ products: [] });
      if (url === '/api/categories') return Promise.resolve({ categories: [] });
      return Promise.resolve({});
    });

    const { findByText } = render(<BrowseScreen navigation={navigation} />);

    await findByText(BUYER_MAIN_UI.browse.noProducts);
  });

  it('handles cart checkout and order placement with remarks', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify([
        { product, cartons: 2, minOrder: 2, unitPrice: 120, quantity: 4, remarks: 'Morning delivery' },
      ]),
    );
    const mockedApiPost = api.post as MockedFunction<typeof api.post>;
    mockedApiPost.mockResolvedValue({ id: 'o1' });

    const { findByText, getByText } = render(<CartScreen navigation={navigation} />);
    await findByText('Rice');
    await findByText('Remarks: Morning delivery');

    fireEvent.click(getByText(BUYER_MAIN_UI.cart.placeOrder));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.resources.orders, {
        items: [{ productId: 'p1', quantity: 4, remarks: 'Morning delivery' }],
      });
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEYS.cart);
      expect(navigation.navigate).toHaveBeenCalledWith('Orders');
    });
  });

  it('updates cartons and removes item in cart', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify([
        { product, cartons: 2, minOrder: 2, unitPrice: 120, quantity: 4 },
        { product: product2, cartons: 1, minOrder: 1, unitPrice: 120, quantity: 1 },
      ]),
    );

    const { findByText, getAllByText } = render(<CartScreen navigation={navigation} />);
    await findByText('Rice');
    await findByText('Dal');

    fireEvent.click(getAllByText(BUYER_MAIN_UI.cart.increment)[0]);
    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([
          { product, cartons: 3, minOrder: 2, unitPrice: 120, quantity: 6 },
          { product: product2, cartons: 1, minOrder: 1, unitPrice: 120, quantity: 1 },
        ]),
      );
    });

    fireEvent.click(getAllByText(BUYER_MAIN_UI.cart.decrement)[0]);
    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([
          { product, cartons: 2, minOrder: 2, unitPrice: 120, quantity: 4 },
          { product: product2, cartons: 1, minOrder: 1, unitPrice: 120, quantity: 1 },
        ]),
      );
    });

    fireEvent.click(getAllByText(BUYER_MAIN_UI.cart.removeIcon)[0]);
    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([{ product: product2, cartons: 1, minOrder: 1, unitPrice: 120, quantity: 1 }]),
      );
    });
  });

  it('does not decrement cartons below 1', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify([{ product, cartons: 1, minOrder: 2, unitPrice: 120, quantity: 2 }]),
    );

    const { findByText, getByText } = render(<CartScreen navigation={navigation} />);
    await findByText('Rice');

    fireEvent.click(getByText(BUYER_MAIN_UI.cart.decrement));

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
        STORAGE_KEYS.cart,
        JSON.stringify([{ product, cartons: 1, minOrder: 2, unitPrice: 120, quantity: 2 }]),
      );
    });
  });

  it('disables checkout when cart has locked price items', async () => {
    const lockedProduct = { ...product, priceVisible: false };
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify([{ product: lockedProduct, quantity: 2 }]),
    );

    const { findByText, findAllByText, getByText } = render(<CartScreen navigation={navigation} />);
    await findByText('Rice');

    await findByText(BUYER_MAIN_UI.cart.lockedPriceLabel);
    await findByText(BUYER_MAIN_UI.cart.lockedItemsCheckoutMessage);
    const placeholders = await findAllByText(BUYER_MAIN_UI.cart.lockedTotalPlaceholder);
    expect(placeholders.length).toBeGreaterThan(0);

    fireEvent.click(getByText(BUYER_MAIN_UI.cart.placeOrder));

    await waitFor(() => {
      expect(api.post).not.toHaveBeenCalled();
    });
  });

  it('handles order placement error and empty cart navigation', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('Order failed'));
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify([{ product, quantity: 2 }]),
    );

    const { findByText, getByText } = render(<CartScreen navigation={navigation} />);
    await findByText('Rice');

    fireEvent.click(getByText(BUYER_MAIN_UI.cart.placeOrder));
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Order failed');
    });

    vi.mocked(AsyncStorage.getItem).mockResolvedValueOnce(null);
    const empty = render(<CartScreen navigation={navigation} />);
    await empty.findByText(BUYER_MAIN_UI.cart.emptyTitle);
    fireEvent.click(empty.getByText(BUYER_MAIN_UI.cart.browseProducts));
    expect(navigation.navigate).toHaveBeenCalledWith('Browse');
  });

  it('renders orders list', async () => {
    const { findByText } = render(<OrdersScreen />);

    await findByText('PENDING');
    await findByText(formatUiString(BUYER_MAIN_UI.orders.itemQuantityTemplate, { name: 'Rice', quantity: 2 }));
  });

  it('renders empty orders state', async () => {
    const mockedApiGet = api.get as MockedFunction<typeof api.get>;
    mockedApiGet.mockImplementation((url: string) => {
      if (url === '/api/orders') return Promise.resolve({ orders: [] });
      return Promise.resolve({});
    });

    const { findByText } = render(<OrdersScreen />);

    await findByText(BUYER_MAIN_UI.orders.emptyTitle);
  });

  it('shows user and logs out from profile', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify({ name: 'Buyer One', email: 'buyer1@example.com' }),
    );

    const { findByText, getByText } = render(<ProfileScreen navigation={navigation} />);
    await findByText('Buyer One');

    fireEvent.click(getByText(BUYER_MAIN_UI.profile.logout));

    await waitFor(() => {
      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.cart]);
      expect(navigation.replace).toHaveBeenCalledWith('Login');
    });
  });

  it('shows fallback user name when profile is empty', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);

    const { findByText } = render(<ProfileScreen navigation={navigation} />);
    await findByText(BUYER_MAIN_UI.profile.fallbackName);
  });
});
