import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginScreen, RegisterScreen } from './AuthScreens';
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
    post: vi.fn(),
  },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
  },
}));

describe('seller AuthScreens', () => {
  const navigation = {
    replace: vi.fn(),
    navigate: vi.fn(),
    goBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (AsyncStorage.getItem as any).mockResolvedValue(null);
  });

  it('redirects login screen when token already exists', async () => {
    (AsyncStorage.getItem as any).mockResolvedValue('token');
    render(<LoginScreen navigation={navigation} />);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation alert for empty login fields', async () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText('Sign In'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please fill all fields');
    });
  });

  it('logs in seller and stores auth data', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-1',
      user: { role: 'SELLER', name: 'S', email: 's@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText('Email'), { target: { value: 's@example.com' } });
    fireEvent.change(getByPlaceholderText('Password'), { target: { value: 'pass1234' } });
    fireEvent.click(getByText('Sign In'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/auth/login', { email: 's@example.com', password: 'pass1234' });
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('token', 'token-1');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'user',
        JSON.stringify({ role: 'SELLER', name: 'S', email: 's@example.com' }),
      );
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('rejects non-seller login attempts', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-2',
      user: { role: 'BUYER', name: 'B', email: 'b@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText('Email'), { target: { value: 'b@example.com' } });
    fireEvent.change(getByPlaceholderText('Password'), { target: { value: 'pass1234' } });
    fireEvent.click(getByText('Sign In'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'This app is for sellers only. Please use the buyer app.',
      );
      expect(navigation.replace).not.toHaveBeenCalledWith('Main');
    });
  });

  it('shows API error on login failure', async () => {
    (api.post as any).mockRejectedValue(new Error('Bad credentials'));

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText('Email'), { target: { value: 's@example.com' } });
    fireEvent.change(getByPlaceholderText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(getByText('Sign In'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Bad credentials');
    });
  });

  it('navigates from login to register', () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText('Register'));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
  });

  it('registers seller and navigates to Main', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-3',
      user: { role: 'SELLER', name: 'Seller One', email: 'seller1@example.com' },
    });

    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText('Business Name*'), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText('Email*'), { target: { value: 'seller1@example.com' } });
    fireEvent.change(getByPlaceholderText('Password*'), { target: { value: 'pass1234' } });
    fireEvent.change(getByPlaceholderText('Phone (optional)'), { target: { value: '9991112222' } });
    fireEvent.change(getByPlaceholderText('Business Address (optional)'), { target: { value: 'Addr' } });
    fireEvent.click(getAllByText('Create Account')[1]);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/auth/register', {
        name: 'Seller One',
        email: 'seller1@example.com',
        password: 'pass1234',
        phone: '9991112222',
        address: 'Addr',
        role: 'SELLER',
      });
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation alert for missing required register fields', async () => {
    const { getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getAllByText('Create Account')[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please fill required fields');
    });
  });

  it('shows API error on register failure', async () => {
    (api.post as any).mockRejectedValue(new Error('Email exists'));

    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText('Business Name*'), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText('Email*'), { target: { value: 'seller1@example.com' } });
    fireEvent.change(getByPlaceholderText('Password*'), { target: { value: 'pass1234' } });
    fireEvent.click(getAllByText('Create Account')[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Email exists');
    });
  });

  it('navigates back from register screen', () => {
    const { getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getByText('Sign In'));
    expect(navigation.goBack).toHaveBeenCalled();
  });
});
