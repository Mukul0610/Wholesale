import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from './page';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';

const REGISTER_UI = UI_STRINGS.auth.register;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('register page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends OTP and displays dev code', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ otp: '654321' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));

    await findByText(formatUiString(AUTH_COMMON_UI.devOtpTemplate, { otp: '654321' }));
  });

  it('submits registration and redirects', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 't' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText(REGISTER_UI.fullNamePlaceholder), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });

    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getAllByText(REGISTER_UI.submit)[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '123456' } });
    fireEvent.click(getAllByText(REGISTER_UI.submit)[1]);

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(ROUTES.dashboard);
    });
  });

  it('shows API error when register fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'exists' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText, findByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText(REGISTER_UI.fullNamePlaceholder), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });

    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getAllByText(REGISTER_UI.submit)[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '123456' } });
    fireEvent.click(getAllByText(REGISTER_UI.submit)[1]);

    await findByText('exists');
  });

  it('shows error when OTP send fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'otp failed' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));

    await findByText('otp failed');
  });

  it('toggles role selection to seller', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, container } = render(<RegisterPage />);
    fireEvent.click(getByText(REGISTER_UI.sellerRoleName));

    const selected = container.querySelectorAll('.role-option.selected');
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toContain(REGISTER_UI.sellerRoleName);
  });

  it('updates all form fields and falls back to generic submit error for non-Error throws', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockRejectedValueOnce('nope');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText, findByText } = render(<RegisterPage />);

    fireEvent.click(getByText(REGISTER_UI.sellerRoleName));
    fireEvent.click(getByText(REGISTER_UI.buyerRoleName));
    fireEvent.change(getByPlaceholderText(REGISTER_UI.fullNamePlaceholder), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.phonePlaceholder), { target: { value: '+911234' } });
    fireEvent.change(getByPlaceholderText(REGISTER_UI.addressPlaceholder), { target: { value: 'Addr' } });

    fireEvent.click(getByText(AUTH_COMMON_UI.sendOtp));
    await waitFor(() => expect(getAllByText(REGISTER_UI.submit)[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText(AUTH_COMMON_UI.otpPlaceholderReady), { target: { value: '222222' } });
    fireEvent.click(getAllByText(REGISTER_UI.submit)[1]);

    await findByText(REGISTER_UI.fallbackSubmitError);
  });
});
