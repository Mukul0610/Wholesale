import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductsScreen } from './MainScreens';
import { api } from '../api';
import { Alert } from 'react-native';
import { API_ENDPOINTS, UI_STRINGS } from '../constants';

const SELLER_MAIN_UI = UI_STRINGS.main;

type AlertButton = {
  text?: string;
  onPress?: () => void;
};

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
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('seller ProductsScreen', () => {
  const navigation = {
    replace: vi.fn(),
    addListener: vi.fn(() => vi.fn()),
  };

  const product = {
    id: 'p1',
    name: 'Wheat',
    description: 'Fine wheat',
    price: 90,
    minOrder: 1,
    unit: 'kg',
    stock: 15,
    image: null,
    category: { id: 'c1', name: 'Grains', icon: '🌾' },
    seller: { id: 's1', name: 'Seller One' },
  };

  const order = {
    id: 'o1',
    status: 'PENDING',
    total: 180,
    createdAt: '2026-03-17T00:00:00.000Z',
    buyer: { id: 'b1', name: 'Buyer A', email: 'buyer@example.com' },
    items: [{ id: 'oi1', quantity: 2, price: 90, product }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/api/products?sellerId=me') {
        return Promise.resolve({ products: [product] });
      }
      if (url === '/api/categories') {
        return Promise.resolve({ categories: [{ id: 'c1', name: 'Grains', icon: '🌾' }] });
      }
      if (url === '/api/orders') {
        return Promise.resolve({ orders: [order] });
      }
      return Promise.resolve({});
    });
  });

  it('renders products and opens add modal', async () => {
    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);

    await findByText('Wheat');
    fireEvent.click(getByText(SELLER_MAIN_UI.products.addButton));

    await waitFor(() => {
      expect(getByText(SELLER_MAIN_UI.products.modalTitleNew)).toBeTruthy();
    });
  });

  it('creates a new product from modal', async () => {
    vi.mocked(api.post).mockResolvedValue({ id: 'p2' });

    const { findByText, getByText, getByPlaceholderText } = render(
      <ProductsScreen navigation={navigation} />,
    );
    await findByText('Wheat');

    fireEvent.click(getByText(SELLER_MAIN_UI.products.addButton));
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.productNamePlaceholder), {
      target: { value: 'Rice' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.descriptionPlaceholder), {
      target: { value: 'Long grain' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.pricePlaceholder), {
      target: { value: '120' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.minOrderPlaceholder), {
      target: { value: '2' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.stockPlaceholder), {
      target: { value: '20' },
    });
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.unitPlaceholder), {
      target: { value: 'kg' },
    });
    fireEvent.click(getByText('🌾 Grains'));
    fireEvent.click(getByText(SELLER_MAIN_UI.products.createButton));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.resources.products, {
        name: 'Rice',
        description: 'Long grain',
        price: '120',
        minOrder: '2',
        unit: 'kg',
        stock: '20',
        categoryId: 'c1',
        image: '',
      });
      expect(Alert.alert).toHaveBeenCalledWith(
        SELLER_MAIN_UI.products.successTitle,
        SELLER_MAIN_UI.products.productCreated,
      );
    });
  });

  it('shows save error when create product fails', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('Create failed'));

    const { findByText, getByText, getByPlaceholderText } = render(
      <ProductsScreen navigation={navigation} />,
    );
    await findByText('Wheat');

    fireEvent.click(getByText(SELLER_MAIN_UI.products.addButton));
    fireEvent.change(getByPlaceholderText(SELLER_MAIN_UI.products.productNamePlaceholder), {
      target: { value: 'Rice' },
    });
    fireEvent.click(getByText(SELLER_MAIN_UI.products.createButton));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Create failed');
    });
  });

  it('edits and saves an existing product', async () => {
    vi.mocked(api.put).mockResolvedValue({});

    const { findByText, getByText, getByDisplayValue } = render(
      <ProductsScreen navigation={navigation} />,
    );
    await findByText('Wheat');

    fireEvent.click(getByText(SELLER_MAIN_UI.products.editButton));
    await waitFor(() => {
      expect(getByText(SELLER_MAIN_UI.products.modalTitleEdit)).toBeTruthy();
    });

    fireEvent.change(getByDisplayValue('Wheat'), { target: { value: 'Wheat Plus' } });
    fireEvent.click(getByText(SELLER_MAIN_UI.products.saveButton));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.products}/p1`, {
        name: 'Wheat Plus',
        description: 'Fine wheat',
        price: '90',
        minOrder: '1',
        unit: 'kg',
        stock: '15',
        categoryId: 'c1',
        image: '',
      });
      expect(Alert.alert).toHaveBeenCalledWith(
        SELLER_MAIN_UI.products.successTitle,
        SELLER_MAIN_UI.products.productUpdated,
      );
    });
  });

  it('deletes product after confirmation', async () => {
    vi.mocked(api.delete).mockResolvedValue({});
    vi.mocked(Alert.alert).mockImplementation((title: string, _message?: string, buttons?: AlertButton[]) => {
      if (title === SELLER_MAIN_UI.products.deleteTitle) {
        const deleteButton = buttons?.find(
          (button) => button.text === SELLER_MAIN_UI.products.deleteAction,
        );
        deleteButton?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);
    await findByText('Wheat');

    fireEvent.click(getByText(SELLER_MAIN_UI.products.deleteButton));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.products}/p1`);
    });
  });

  it('handles modal cancel action', async () => {
    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);
    await findByText('Wheat');

    fireEvent.click(getByText(SELLER_MAIN_UI.products.addButton));
    await waitFor(() => {
      expect(getByText(SELLER_MAIN_UI.products.modalTitleNew)).toBeTruthy();
    });

    fireEvent.click(getByText(SELLER_MAIN_UI.products.cancelButton));
    await waitFor(() => {
      expect(api.post).not.toHaveBeenCalled();
      expect(api.put).not.toHaveBeenCalled();
    });
  });
});
