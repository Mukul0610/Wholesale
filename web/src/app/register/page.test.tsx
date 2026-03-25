import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from './page';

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
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));

    await findByText('Dev OTP: 654321');
  });

  it('submits registration and redirects', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 't' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText('John Doe'), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });

    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getAllByText('Create Account')[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '123456' } });
    fireEvent.click(getAllByText('Create Account')[1]);

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows API error when register fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'exists' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText, findByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText('John Doe'), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });

    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getAllByText('Create Account')[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '123456' } });
    fireEvent.click(getAllByText('Create Account')[1]);

    await findByText('exists');
  });

  it('shows error when OTP send fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'otp failed' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, findByText } = render(<RegisterPage />);
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.click(getByText('Send OTP'));

    await findByText('otp failed');
  });

  it('toggles role selection to seller', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, container } = render(<RegisterPage />);
    fireEvent.click(getByText('Seller'));

    const selected = container.querySelectorAll('.role-option.selected');
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toContain('Seller');
  });

  it('updates all form fields and falls back to generic submit error for non-Error throws', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockRejectedValueOnce('nope');
    vi.stubGlobal('fetch', fetchMock);

    const { getByPlaceholderText, getByText, getAllByText, findByText } = render(<RegisterPage />);

    fireEvent.click(getByText('Seller'));
    fireEvent.click(getByText('Buyer'));
    fireEvent.change(getByPlaceholderText('John Doe'), { target: { value: 'John' } });
    fireEvent.change(getByPlaceholderText('+91 9876543210'), { target: { value: '+911234' } });
    fireEvent.change(getByPlaceholderText('Your business address'), { target: { value: 'Addr' } });

    fireEvent.click(getByText('Send OTP'));
    await waitFor(() => expect(getAllByText('Create Account')[1].hasAttribute('disabled')).toBe(false));

    fireEvent.change(getByPlaceholderText('Enter 6-digit OTP'), { target: { value: '222222' } });
    fireEvent.click(getAllByText('Create Account')[1]);

    await findByText('Registration failed');
  });
});
