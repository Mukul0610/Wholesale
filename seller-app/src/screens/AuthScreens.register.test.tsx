import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterScreen } from './AuthScreens';
import { api } from '../api';
import { Alert } from 'react-native';
import { API_ENDPOINTS, ROLES, UI_STRINGS } from '../constants';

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
    setItem: vi.fn(),
  },
}));

describe('seller RegisterScreen', () => {
  const navigation = {
    replace: vi.fn(),
    goBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers seller and navigates to Main', async () => {
    vi.mocked(api.post).mockResolvedValue({
      token: 'token-3',
      user: { role: ROLES.SELLER, name: 'Seller One', email: 'seller1@example.com' },
    });

    const { getByPlaceholderText, getAllByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), {
      target: { value: 'Seller One' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), {
      target: { value: 'seller1@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.phonePlaceholder), {
      target: { value: '9991112222' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.addressPlaceholder), {
      target: { value: 'Addr' },
    });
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

  it('shows required-field validation', async () => {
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
    vi.mocked(api.post).mockRejectedValue(new Error('Email exists'));

    const { getByPlaceholderText, getAllByText } = render(
      <RegisterScreen navigation={navigation} />,
    );
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), {
      target: { value: 'Seller One' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), {
      target: { value: 'seller1@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(UI_STRINGS.common.alertErrorTitle, 'Email exists');
    });
  });

  it('shows invalid password validation', async () => {
    const { getByPlaceholderText, getAllByText } = render(
      <RegisterScreen navigation={navigation} />,
    );
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), {
      target: { value: 'Seller One' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), {
      target: { value: 'seller1@example.com' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), {
      target: { value: '12345' },
    });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.register.invalidPasswordError,
      );
    });
  });

  it('shows invalid email validation', async () => {
    const { getByPlaceholderText, getAllByText } = render(
      <RegisterScreen navigation={navigation} />,
    );
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.namePlaceholder), {
      target: { value: 'Seller One' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.emailPlaceholder), {
      target: { value: 'invalid-email' },
    });
    fireEvent.change(getByPlaceholderText(UI_STRINGS.auth.register.passwordPlaceholder), {
      target: { value: 'pass1234' },
    });
    fireEvent.click(getAllByText(UI_STRINGS.auth.register.submit)[1]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        UI_STRINGS.common.alertErrorTitle,
        UI_STRINGS.auth.register.invalidEmailError,
      );
    });
  });

  it('navigates back from register screen', () => {
    const { getByText } = render(<RegisterScreen navigation={navigation} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.loginAction));
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('does not throw when back is unavailable', () => {
    const navWithoutBack = {
      replace: vi.fn(),
    };

    const { getByText } = render(<RegisterScreen navigation={navWithoutBack} />);
    fireEvent.click(getByText(UI_STRINGS.auth.register.loginAction));
    expect(navWithoutBack.replace).not.toHaveBeenCalled();
  });
});
