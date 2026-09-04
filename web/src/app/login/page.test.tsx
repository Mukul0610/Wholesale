import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from './page';
import { API_ENDPOINTS, ROUTES, UI_STRINGS } from '@/lib/constants';

const LOGIN_UI = UI_STRINGS.auth.login;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/lib/phoneUtils', () => ({
  normalizePhoneInput: (v: string) => v.startsWith('+') ? v : `+91${v}`,
}));

describe('login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders login form with phone and password fields', () => {
    const { getByPlaceholderText, getByText } = render(<LoginPage />);

    expect(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder)).toBeTruthy();
    expect(getByPlaceholderText(AUTH_COMMON_UI.passwordPlaceholder)).toBeTruthy();
    expect(getByText(LOGIN_UI.submit)).toBeTruthy();
  });

  it('filters non-digit characters from phone input', () => {
    const { getByPlaceholderText } = render(<LoginPage />);
    const phoneInput = getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder) as HTMLInputElement;

    fireEvent.change(phoneInput, { target: { value: '+91 9876-543210' } });
    expect(phoneInput.value).toBe('+919876543210');
  });

  it('submits login and redirects to dashboard', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ token: 'tok', user: { id: 'u1', role: 'BUYER' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '9876543210' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.passwordPlaceholder), { target: { value: 'secret123' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(ROUTES.dashboard);
    });

    // Verify phone was normalized before sending
    const callBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(callBody.phone).toBe('+919876543210');
  });

  it('shows error when login fails', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Invalid password' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+919876543210' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.passwordPlaceholder), { target: { value: 'wrong' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await findByText('Invalid password');
  });

  it('handles non-Error throw during submit with fallback message', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce('oops');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.passwordPlaceholder), { target: { value: 'secret' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await findByText(LOGIN_UI.fallbackSubmitError);
  });

  it('shows register link', () => {
    const { getByText } = render(<LoginPage />);
    expect(getByText(LOGIN_UI.registerAction)).toBeTruthy();
  });
});
