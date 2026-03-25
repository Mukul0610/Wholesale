import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrdersScreen, ProductsScreen, ProfileScreen } from './MainScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

vi.mock('react-native', async () => {
  const actual = await vi.importActual<any>('react-native-web');
  return {
    ...actual,
    Alert: { alert: vi.fn() },
    Platform: { ...actual.Platform, OS: 'web' },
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

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    multiRemove: vi.fn(),
  },
}));

describe('seller MainScreens', () => {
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
    (api.get as any).mockImplementation((url: string) => {
      if (url === '/api/products?sellerId=me') return Promise.resolve({ products: [product] });
      if (url === '/api/categories') return Promise.resolve({ categories: [{ id: 'c1', name: 'Grains', icon: '🌾' }] });
      if (url === '/api/orders') return Promise.resolve({ orders: [order] });
      return Promise.resolve({});
    });
    (AsyncStorage.getItem as any).mockResolvedValue(null);
  });

  it('renders products and opens add modal', async () => {
    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);

    await findByText('Wheat');
    fireEvent.click(getByText('+ Add'));

    await waitFor(() => {
      expect(getByText('📦 New Product')).toBeTruthy();
    });
  });

  it('creates new product from modal', async () => {
    (api.post as any).mockResolvedValue({ id: 'p2' });

    const { findByText, getByText, getByPlaceholderText } = render(
      <ProductsScreen navigation={navigation} />,
    );

    await findByText('Wheat');
    fireEvent.click(getByText('+ Add'));

    fireEvent.change(getByPlaceholderText('Product Name'), { target: { value: 'Rice' } });
    fireEvent.change(getByPlaceholderText('Description'), { target: { value: 'Long grain' } });
    fireEvent.change(getByPlaceholderText('Price (₹)'), { target: { value: '120' } });
    fireEvent.change(getByPlaceholderText('Min Order'), { target: { value: '2' } });
    fireEvent.change(getByPlaceholderText('Stock'), { target: { value: '20' } });
    fireEvent.change(getByPlaceholderText('Unit (piece, kg...)'), { target: { value: 'kg' } });
    fireEvent.click(getByText('🌾 Grains'));
    fireEvent.click(getByText('Create'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/products', {
        name: 'Rice',
        description: 'Long grain',
        price: '120',
        minOrder: '2',
        unit: 'kg',
        stock: '20',
        categoryId: 'c1',
        image: '',
      });
      expect(Alert.alert).toHaveBeenCalledWith('Success', 'Product created');
    });
  });

  it('shows save error when create product fails', async () => {
    (api.post as any).mockRejectedValue(new Error('Create failed'));

    const { findByText, getByText, getByPlaceholderText } = render(
      <ProductsScreen navigation={navigation} />,
    );

    await findByText('Wheat');
    fireEvent.click(getByText('+ Add'));

    fireEvent.change(getByPlaceholderText('Product Name'), { target: { value: 'Rice' } });
    fireEvent.click(getByText('Create'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Create failed');
    });
  });

  it('edits and saves an existing product', async () => {
    (api.put as any).mockResolvedValue({});

    const { findByText, getByText, getByDisplayValue } = render(
      <ProductsScreen navigation={navigation} />,
    );

    await findByText('Wheat');
    fireEvent.click(getByText('✏️ Edit'));

    await waitFor(() => {
      expect(getByText('✏️ Edit Product')).toBeTruthy();
    });

    fireEvent.change(getByDisplayValue('Wheat'), { target: { value: 'Wheat Plus' } });
    fireEvent.click(getByText('Save'));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/api/products/p1', {
        name: 'Wheat Plus',
        description: 'Fine wheat',
        price: '90',
        minOrder: '1',
        unit: 'kg',
        stock: '15',
        categoryId: 'c1',
        image: '',
      });
      expect(Alert.alert).toHaveBeenCalledWith('Success', 'Product updated');
    });
  });

  it('deletes product after confirmation', async () => {
    (api.delete as any).mockResolvedValue({});
    (Alert.alert as any).mockImplementation((title: string, _msg: string, buttons?: any[]) => {
      if (title === 'Delete') {
        const del = buttons?.find((b: any) => b.text === 'Delete');
        del?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);
    await findByText('Wheat');

    fireEvent.click(getByText('🗑️ Delete'));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/api/products/p1');
    });
  });

  it('updates order status after confirmation', async () => {
    (api.put as any).mockResolvedValue({});
    (Alert.alert as any).mockImplementation((title: string, _msg: string, buttons?: any[]) => {
      if (title === 'Update') {
        const yes = buttons?.find((b: any) => b.text === 'Yes');
        yes?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<OrdersScreen />);
    await findByText('PENDING');

    fireEvent.click(getByText('✓ Confirm'));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/api/orders/o1', { status: 'CONFIRMED' });
    });
  });

  it('updates shipped and delivered states', async () => {
    (api.get as any).mockResolvedValueOnce({
      orders: [{ ...order, status: 'CONFIRMED' }],
    });
    (api.put as any).mockResolvedValue({});
    (Alert.alert as any).mockImplementation((title: string, _msg: string, buttons?: any[]) => {
      if (title === 'Update') {
        const yes = buttons?.find((b: any) => b.text === 'Yes');
        yes?.onPress?.();
      }
    });

    const confirmed = render(<OrdersScreen />);
    await confirmed.findByText('CONFIRMED');
    fireEvent.click(confirmed.getByText('🚚 Ship'));
    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/api/orders/o1', { status: 'SHIPPED' });
    });

    (api.get as any).mockResolvedValueOnce({
      orders: [{ ...order, status: 'SHIPPED' }],
    });
    const shipped = render(<OrdersScreen />);
    await shipped.findByText('SHIPPED');
    fireEvent.click(shipped.getByText('✓ Delivered'));
    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/api/orders/o1', { status: 'DELIVERED' });
    });
  });

  it('cancels order from pending state', async () => {
    (api.put as any).mockResolvedValue({});
    (Alert.alert as any).mockImplementation((title: string, _msg: string, buttons?: any[]) => {
      if (title === 'Update') {
        const yes = buttons?.find((b: any) => b.text === 'Yes');
        yes?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<OrdersScreen />);
    await findByText('PENDING');

    fireEvent.click(getByText('✕ Cancel'));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/api/orders/o1', { status: 'CANCELLED' });
    });
  });

  it('handles create modal cancel press', async () => {
    const { findByText, getByText } = render(<ProductsScreen navigation={navigation} />);
    await findByText('Wheat');

    fireEvent.click(getByText('+ Add'));
    await waitFor(() => {
      expect(getByText('📦 New Product')).toBeTruthy();
    });

    fireEvent.click(getByText('Cancel'));
    await waitFor(() => {
      expect(api.post).not.toHaveBeenCalled();
      expect(api.put).not.toHaveBeenCalled();
    });
  });

  it('loads profile and logs out', async () => {
    (AsyncStorage.getItem as any).mockResolvedValue(
      JSON.stringify({ name: 'Seller One', email: 'seller1@example.com' }),
    );

    const { findByText, getByText } = render(<ProfileScreen navigation={navigation} />);

    await findByText('Seller One');
    fireEvent.click(getByText('Logout'));

    await waitFor(() => {
      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith(['token', 'user']);
      expect(navigation.replace).toHaveBeenCalledWith('Login');
    });
  });
});
