import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from './page';
import { API_ENDPOINTS, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';

const LOGIN_UI = UI_STRINGS.auth.login;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends OTP and shows dev OTP', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ otp: '123456' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));

    await findByText(formatUiString(AUTH_COMMON_UI.devOtpTemplate, { otp: '123456' }));
    expect(fetchMock).toHaveBeenCalledWith(API_ENDPOINTS.auth.startOtp, expect.any(Object));
  });

  it('submits login and redirects to dashboard', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 't' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getByText(LOGIN_UI.submit).hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '123456' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(ROUTES.dashboard);
    });
  });

  it('shows error when OTP send fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'bad phone' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: 'x' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));

    await findByText('bad phone');
  });

  it('shows error when login submit fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'bad otp' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getByText(LOGIN_UI.submit).hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '000000' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await findByText('bad otp');
  });

  it('handles non-Error throw during OTP send with fallback message', async () => {
    const fetchMock = vi.fn().mockRejectedValue('bad');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));

    await findByText(AUTH_COMMON_UI.fallbackSendOtpError);
  });

  it('handles non-Error throw during submit with fallback message', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockRejectedValueOnce('oops');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getByText(LOGIN_UI.submit).hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '111111' } });
    fireEvent.click(getByText(LOGIN_UI.submit));

    await findByText(LOGIN_UI.fallbackSubmitError);
  });
});
