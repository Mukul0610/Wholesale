import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrdersScreen, ProfileScreen } from './MainScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_ENDPOINTS, STORAGE_KEYS, UI_STRINGS } from '../constants';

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
    put: vi.fn(),
  },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    multiRemove: vi.fn(),
  },
}));

describe('seller Orders and Profile screens', () => {
  const navigation = {
    replace: vi.fn(),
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
    vi.mocked(api.get).mockResolvedValue({ orders: [order] });
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  });

  it('updates order status after confirmation', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    vi.mocked(Alert.alert).mockImplementation((title: string, _message?: string, buttons?: AlertButton[]) => {
      if (title === SELLER_MAIN_UI.orders.updateTitle) {
        const yesButton = buttons?.find((button) => button.text === SELLER_MAIN_UI.orders.yesAction);
        yesButton?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<OrdersScreen />);
    await findByText('PENDING');

    fireEvent.click(getByText(SELLER_MAIN_UI.orders.confirmAction));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.orders}/o1`, {
        status: 'CONFIRMED',
      });
    });
  });

  it('updates shipped and delivered states', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    vi.mocked(Alert.alert).mockImplementation((title: string, _message?: string, buttons?: AlertButton[]) => {
      if (title === SELLER_MAIN_UI.orders.updateTitle) {
        const yesButton = buttons?.find((button) => button.text === SELLER_MAIN_UI.orders.yesAction);
        yesButton?.onPress?.();
      }
    });

    vi.mocked(api.get)
      .mockResolvedValueOnce({ orders: [{ ...order, status: 'CONFIRMED' }] })
      .mockResolvedValueOnce({ orders: [{ ...order, status: 'SHIPPED' }] });

    const confirmed = render(<OrdersScreen />);
    await confirmed.findByText('CONFIRMED');
    fireEvent.click(confirmed.getByText(SELLER_MAIN_UI.orders.shipAction));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.orders}/o1`, {
        status: 'SHIPPED',
      });
    });

    const shipped = render(<OrdersScreen />);
    await shipped.findByText('SHIPPED');
    fireEvent.click(shipped.getByText(SELLER_MAIN_UI.orders.deliveredAction));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.orders}/o1`, {
        status: 'DELIVERED',
      });
    });
  });

  it('cancels order from pending state', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    vi.mocked(Alert.alert).mockImplementation((title: string, _message?: string, buttons?: AlertButton[]) => {
      if (title === SELLER_MAIN_UI.orders.updateTitle) {
        const yesButton = buttons?.find((button) => button.text === SELLER_MAIN_UI.orders.yesAction);
        yesButton?.onPress?.();
      }
    });

    const { findByText, getByText } = render(<OrdersScreen />);
    await findByText('PENDING');

    fireEvent.click(getByText(SELLER_MAIN_UI.orders.cancelOrderAction));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.resources.orders}/o1`, {
        status: 'CANCELLED',
      });
    });
  });

  it('loads profile and logs out', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(
      JSON.stringify({ name: 'Seller One', email: 'seller1@example.com' }),
    );

    const { findByText, getByText } = render(<ProfileScreen navigation={navigation} />);
    await findByText('Seller One');

    fireEvent.click(getByText(SELLER_MAIN_UI.profile.logout));

    await waitFor(() => {
      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([STORAGE_KEYS.token, STORAGE_KEYS.user]);
      expect(navigation.replace).toHaveBeenCalledWith('Login');
    });
  });
});
