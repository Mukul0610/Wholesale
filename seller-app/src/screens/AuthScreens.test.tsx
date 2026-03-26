import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginScreen, RegisterScreen } from './AuthScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_ENDPOINTS, ROLES, STORAGE_KEYS, UI_STRINGS } from '../constants';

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
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.emptyFieldsError);
    });
  });

  it('logs in seller and stores auth data', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-1',
      user: { role: 'SELLER', name: 'S', email: 's@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), { target: { value: 's@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.login, { email: 's@example.com', password: 'pass1234' });
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.token, 'token-1');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.user,
        JSON.stringify({ role: ROLES.SELLER, name: 'S', email: 's@example.com' }),
      );
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('rejects non-seller login attempts', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-2',
      user: { role: ROLES.BUYER, name: 'B', email: 'b@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), { target: { value: 'b@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.wrongRoleError);
      expect(navigation.replace).not.toHaveBeenCalledWith('Main');
    });
  });

  it('shows API error on login failure', async () => {
    (api.post as any).mockRejectedValue(new Error('Bad credentials'));

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), { target: { value: 's@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), { target: { value: 'wrong12' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Bad credentials');
    });
  });

  it('shows invalid email alert for malformed login email', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), { target: { value: 'invalid-email' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.invalidEmailError);
    });
  });

  it('shows invalid password alert for short login password', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), { target: { value: 'seller@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), { target: { value: '12345' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.invalidPasswordError);
    });
  });

  it('navigates from login to register', () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.registerAction));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
  });

  it('registers seller and navigates to Main', async () => {
    (api.post as any).mockResolvedValue({
      token: 'token-3',
      user: { role: ROLES.SELLER, name: 'Seller One', email: 'seller1@example.com' },
    });

    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), { target: { value: 'seller1@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.addressPlaceholder), { target: { value: 'Addr' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.register, {
        name: 'Seller One',
        email: 'seller1@example.com',
        password: 'pass1234',
        phone: '9991112222',
        address: 'Addr',
        role: ROLES.SELLER,
      });
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation alert for missing required register fields', async () => {
    const { getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.requiredFieldsError);
    });
  });

  it('shows API error on register failure', async () => {
    (api.post as any).mockRejectedValue(new Error('Email exists'));

    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), { target: { value: 'seller1@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Email exists');
    });
  });

  it('shows invalid password alert on register for short password', async () => {
    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), { target: { value: 'seller1@example.com' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), { target: { value: '12345' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.invalidPasswordError);
    });
  });

  it('shows invalid email alert on register for malformed email', async () => {
    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Seller One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), { target: { value: 'invalid-email' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), { target: { value: 'pass1234' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.invalidEmailError);
    });
  });

  it('navigates back from register screen', () => {
    const { getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.loginAction));
    expect(navigation.goBack).toHaveBeenCalled();
  });
});
