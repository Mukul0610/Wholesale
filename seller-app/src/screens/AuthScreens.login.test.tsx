import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginScreen } from './AuthScreens';
import { api } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_ENDPOINTS, INPUT_SCHEMAS, ROLES, UI_STRINGS } from '../constants';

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

describe('seller LoginScreen', () => {
  const navigation = {
    replace: vi.fn(),
    navigate: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  });

  it('redirects when token already exists', async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue('token');
    render(<LoginScreen navigation={navigation} />);

    await waitFor(() => {
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('shows validation for empty fields', async () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.emptyFieldsError,
      );
    });
  });

  it('logs in seller and stores auth data', async () => {
    vi.mocked(api.post).mockResolvedValue({
      token: 'token-1',
      user: { role: 'SELLER', name: 'S', email: 's@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 's@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.auth.login, {
        email: 's@example.com',
        password: 'pass1234',
      });
      expect(navigation.replace).toHaveBeenCalledWith('Main');
    });
  });

  it('rejects non-seller role', async () => {
    vi.mocked(api.post).mockResolvedValue({
      token: 'token-2',
      user: { role: ROLES.BUYER, name: 'B', email: 'b@example.com' },
    });

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 'b@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.wrongRoleError,
      );
    });
  });

  it('shows API error message on login failure', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('Bad credentials'));

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 's@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'wrong12' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Bad credentials');
    });
  });

  it('handles non-error login failures', async () => {
    vi.mocked(api.post).mockRejectedValue('unknown');

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 's@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'wrong12' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.common.alertErrorTitle,
      );
    });
  });

  it('falls back to empty-field message for unknown validation issue', async () => {
    const safeParseMock = vi.spyOn(INPUT_SCHEMAS.auth.loginForm, 'safeParse').mockReturnValue({
      success: false,
      error: { issues: [{ path: ['unknown'] }] },
    } as never);

    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 's@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.emptyFieldsError,
      );
    });

    safeParseMock.mockRestore();
  });

  it('shows invalid email validation', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 'invalid-email' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.invalidEmailError,
      );
    });
  });

  it('shows invalid password validation', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.emailPlaceholder), {
      target: { value: 'seller@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.login.passwordPlaceholder), {
      target: { value: '12345' },
    });
    fireEvent.click(getByText(UI_STRINGS.auth.login.submit));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.login.invalidPasswordError,
      );
    });
  });

  it('navigates to register', () => {
    const { getByText } = render(<LoginScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.login.registerAction));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
  });
});
