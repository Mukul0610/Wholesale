import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockedFunction } from 'vitest';
import { LoginScreen, RegisterScreen } from './AuthScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_ENDPOINTS, ROLES, STORAGE_KEYS, UI_STRINGS } from '../constants';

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
    post: vi.fn(),
  },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
  },
}));

describe('buyer AuthScreens', () => {
  const navigation = {
    replace: vi.fn(),
    navigate: vi.fn(),
    goBack: vi.fn(),
  };

  const mockedApiPost = api.post as MockedFunction<typeof api.post>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  });

  it('redirects login screen when token already exists', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue('token');
    render(<LoginScreen navigation={navigation} />);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation alert when sending OTP without phone (login)', async () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.phoneRequiredError,
      );
    });
  });

  it('shows API error on OTP start failure (login)', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.reject(new Error('OTP service down'));
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'OTP service down');
    });
  });

  it('shows validation alert for empty login fields', async () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.emptyFieldsError,
      );
    });
  });

  it('logs in buyer and stores auth data', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true, otp: '123456' });
      if (path === API_ENDPOINTS.auth.login) {
        return Promise.resolve({
          token: 'token-1',
          user: { id: 'u1', role: ROLES.BUYER, name: 'B', phone: '9991112222', email: null },
        });
      }
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.otpStart, { phone: '9991112222' });
    });

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.otpPlaceholder), { target: { value: '123456' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.login, { phone: '9991112222', otp: '123456' });
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.token, 'token-1');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.user,
        JSON.stringify({ id: 'u1', role: ROLES.BUYER, name: 'B', phone: '9991112222', email: null }),
      );
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows non-dev OTP sent alert when server does not return OTP (login)', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true });
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.auth.otp.sentTitle, UI_STRINGS.auth.otp.sentMessage);
    });
  });

  it('rejects non-buyer login attempts', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true });
      if (path === API_ENDPOINTS.auth.login) {
        return Promise.resolve({
          token: 'token-2',
          user: { id: 'u2', role: ROLES.SELLER, name: 'S', phone: '9991112222', email: null },
        });
      }
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.otpStart, { phone: '9991112222' });
    });

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.otpPlaceholder), { target: { value: '123456' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.wrongRoleError,
      );
      expect(navigation.replace).not.toHaveBeenCalledWith('Main');
    });
  });

  it('shows API error on login failure', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true });
      if (path === API_ENDPOINTS.auth.login) return Promise.reject(new Error('Bad credentials'));
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.sendOtp));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.otpStart, { phone: '9991112222' });
    });

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.otpPlaceholder), { target: { value: '111111' } });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Bad credentials');
    });
  });

  it('navigates from login to register', () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.registerAction));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
  });

  it('registers buyer and navigates to Main', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true, otp: '123456' });
      if (path === API_ENDPOINTS.auth.register) {
        return Promise.resolve({
          token: 'token-3',
          user: { id: 'u3', role: ROLES.BUYER, name: 'Buyer One', phone: '9991112222', email: null },
        });
      }
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getAllByText, getByText } = render(<RegisterScreen navigation={navigation} />);

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Buyer One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.register.sendOtp));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.otpStart, { phone: '9991112222' });
    });

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.otpPlaceholder), { target: { value: '123456' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.addressPlaceholder), { target: { value: 'Addr' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.register, {
        name: 'Buyer One',
        phone: '9991112222',
        otp: '123456',
        address: 'Addr',
        role: ROLES.BUYER,
      });
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation alert when sending OTP without phone (register)', async () => {
    const { getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.sendOtp));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.phoneRequiredError,
      );
    });
  });

  it('shows validation alert for missing required register fields', async () => {
    const { getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.register.requiredFieldsError,
      );
    });
  });

  it('shows API error on register failure', async () => {
    mockedApiPost.mockImplementation((path: string) => {
      if (path === API_ENDPOINTS.auth.otpStart) return Promise.resolve({ sent: true });
      if (path === API_ENDPOINTS.auth.register) return Promise.reject(new Error('Phone exists'));
      return Promise.resolve({});
    });

    const { getByPlaceholderText, getAllByText, getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), { target: { value: 'Buyer One' } });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.phonePlaceholder), { target: { value: '9991112222' } });
    fireEvent.click(getByText(UI_STRINGS.auth.register.sendOtp));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.otpStart, { phone: '9991112222' });
    });

    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.otpPlaceholder), { target: { value: '123456' } });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Phone exists');
    });
  });

  it('navigates back from register screen', () => {
    const { getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.loginAction));
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('does not throw when register back navigation is unavailable', () => {
    const navWithoutBack = {
      replace: vi.fn(),
      navigate: vi.fn(),
    };

    const { getByText } = render(<RegisterScreen navigation={navWithoutBack} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.loginAction));
    expect(navWithoutBack.replace).not.toHaveBeenCalled();
  });
});
