import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from './page';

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

    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));

    await findByText('Dev OTP: 123456');
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/otp/start', expect.any(Object));
  });

  it('submits login and redirects to dashboard', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 't' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getByText('Sign In').hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '123456' } });
    fireEvent.click(getByText('Sign In'));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows error when OTP send fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'bad phone' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: 'x' } });
    fireEvent.click(getByText('Send OTP'));

    await findByText('bad phone');
  });

  it('shows error when login submit fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'bad otp' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);

    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getByText('Sign In').hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '000000' } });
    fireEvent.click(getByText('Sign In'));

    await findByText('bad otp');
  });

  it('handles non-Error throw during OTP send with fallback message', async () => {
    const fetchMock = vi.fn().mockRejectedValue('bad');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));

    await findByText('Failed to send OTP');
  });

  it('handles non-Error throw during submit with fallback message', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockRejectedValueOnce('oops');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<LoginPage />);
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getByText('Sign In').hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '111111' } });
    fireEvent.click(getByText('Sign In'));

    await findByText('Login failed');
  });
});
