import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';
import { useSellerCustomerOnboarding } from './useSellerCustomerOnboarding';

const UI = UI_STRINGS.dashboardSeller.customers;

function Harness(props: {
  fetchCustomers: () => Promise<void>;
  showError: (text: string) => void;
  showSuccess: (text: string) => void;
}): React.JSX.Element {
  const hook = useSellerCustomerOnboarding({
    fetchCustomers: props.fetchCustomers,
    showError: props.showError,
    showSuccess: props.showSuccess,
  });

  return (
    <div>
      <div data-testid="name">{hook.customerName}</div>
      <div data-testid="phone">{hook.customerPhone}</div>
      <div data-testid="type">{hook.customerType}</div>
      <div data-testid="editing">{hook.editingCustomerId ?? ''}</div>
      <div data-testid="photo">{hook.customerPhotoUrl}</div>
      <button onClick={() => hook.setCustomerName('Cust A')}>setName</button>
      <button onClick={() => hook.setCustomerPhone('+91 9999999999')}>setPhone</button>
      <button onClick={() => hook.setCustomerPhone('12345')}>setInvalidPhone</button>
      <button onClick={() => hook.setCustomerAddress('Warehouse Road')}>setAddress</button>
      <button onClick={() => hook.setCustomerType('BORROWER')}>setBorrower</button>
      <button onClick={() => hook.startEditingCustomer({ id: 'c1', name: 'Cust E', phone: '8888888888', address: 'A', type: 'CASH', createdAt: '2026-01-01T00:00:00.000Z' })}>startEdit</button>
      <button onClick={hook.cancelEditingCustomer}>cancelEdit</button>
      <button onClick={() => void hook.handleSaveCustomer()}>save</button>
      <input
        data-testid="file-input"
        type="file"
        onChange={(e) => void hook.handleCustomerPhotoSelected(e.target.files)}
      />
    </div>
  );
}

describe('useSellerCustomerOnboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('does nothing when photo input has no file', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { getByTestId } = render(
      <Harness fetchCustomers={vi.fn(async () => {})} showError={vi.fn()} showSuccess={vi.fn()} />,
    );

    fireEvent.change(getByTestId('file-input'), { target: { files: [] } });
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it('uploads photo and saves customer successfully', async () => {
    const fetchCustomers = vi.fn(async () => {});
    const showError = vi.fn();
    const showSuccess = vi.fn();

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ url: 'https://example.com/customer.jpg' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'c1' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, getByTestId } = render(
      <Harness fetchCustomers={fetchCustomers} showError={showError} showSuccess={showSuccess} />,
    );

    fireEvent.change(getByTestId('file-input'), {
      target: { files: [new File(['x'], 'photo.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(getByTestId('photo').textContent).toBe('https://example.com/customer.jpg'));

    fireEvent.click(getByText('setName'));
    fireEvent.click(getByText('setPhone'));
    fireEvent.click(getByText('setAddress'));
    fireEvent.click(getByText('setBorrower'));
    fireEvent.click(getByText('save'));

    await waitFor(() => expect(fetchCustomers).toHaveBeenCalled());
    expect(showSuccess).toHaveBeenCalledWith(UI.successAdded);
    expect(showError).not.toHaveBeenCalled();
    expect(getByTestId('name').textContent).toBe('');
    expect(getByTestId('type').textContent).toBe('CASH');
  });

  it('shows validation error when customer name is missing', async () => {
    const showError = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { getByText } = render(
      <Harness fetchCustomers={vi.fn(async () => {})} showError={showError} showSuccess={vi.fn()} />,
    );

    fireEvent.click(getByText('save'));
    await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.customerNameRequired));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows validation error when phone is not 10 digits', async () => {
    const showError = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { getByText } = render(
      <Harness fetchCustomers={vi.fn(async () => {})} showError={showError} showSuccess={vi.fn()} />,
    );

    fireEvent.click(getByText('setName'));
    fireEvent.click(getByText('setInvalidPhone'));
    fireEvent.click(getByText('save'));

    await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.customerPhoneInvalid));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('updates customer in edit mode using PUT and clears edit mode', async () => {
    const fetchCustomers = vi.fn(async () => {});
    const showError = vi.fn();
    const showSuccess = vi.fn();

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'c1' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, getByTestId } = render(
      <Harness fetchCustomers={fetchCustomers} showError={showError} showSuccess={showSuccess} />,
    );

    fireEvent.click(getByText('startEdit'));
    expect(getByTestId('editing').textContent).toBe('c1');
    fireEvent.click(getByText('save'));

    await waitFor(() => expect(fetchCustomers).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/customers/c1', expect.objectContaining({ method: 'PUT' }));
    expect(showSuccess).toHaveBeenCalledWith(UI.successUpdated);
    expect(getByTestId('editing').textContent).toBe('');
  });

  it('shows server error for upload and save failures', async () => {
    const showError = vi.fn();

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'upload failed' }) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'save failed' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, getByTestId } = render(
      <Harness fetchCustomers={vi.fn(async () => {})} showError={showError} showSuccess={vi.fn()} />,
    );

    fireEvent.change(getByTestId('file-input'), {
      target: { files: [new File(['x'], 'photo.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(showError).toHaveBeenCalledWith('upload failed'));

    fireEvent.click(getByText('setName'));
    fireEvent.click(getByText('setPhone'));
    fireEvent.click(getByText('save'));
    await waitFor(() => expect(showError).toHaveBeenCalledWith('save failed'));
  });

  it('uses fallback errors when upload/save throw non-Error values', async () => {
    const showError = vi.fn();

    const fetchMock = vi.fn()
      .mockRejectedValueOnce('boom')
      .mockRejectedValueOnce({ bad: true });
    vi.stubGlobal('fetch', fetchMock);

    const { getByText, getByTestId } = render(
      <Harness fetchCustomers={vi.fn(async () => {})} showError={showError} showSuccess={vi.fn()} />,
    );

    fireEvent.change(getByTestId('file-input'), {
      target: { files: [new File(['x'], 'photo.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.photoUploadError));

    fireEvent.click(getByText('setName'));
    fireEvent.click(getByText('setPhone'));
    fireEvent.click(getByText('save'));
    await waitFor(() => expect(showError).toHaveBeenCalledWith(UI.fallbackSaveError));
  });
});
