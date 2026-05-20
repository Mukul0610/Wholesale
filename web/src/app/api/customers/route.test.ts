import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';

const getAuthUser = vi.fn();
const findMany = vi.fn();
const findFirst = vi.fn();
const create = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma: { customer: { findMany, findFirst, create } } }));

describe('api/customers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findFirst.mockResolvedValue(null);
  });

  it('GET forbids non-sellers', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER' });
    const { GET } = await import('./route');
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('GET forbids anonymous users', async () => {
    getAuthUser.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('GET lists customers for seller', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findMany.mockResolvedValue([{ id: 'c1' }]);
    const { GET } = await import('./route');
    const res = await GET();
    expect(res.status).toBe(200);
  });

  it('GET handles server error', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findMany.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET();
    expect(res.status).toBe(500);
  });

  it('POST validates payload', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({}) } as never);
    expect(res.status).toBe(400);
  });

  it('POST rejects non-10-digit phone numbers', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '12345' }) } as never);
    expect(res.status).toBe(400);
  });

  it('POST forbids non-seller users', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', userId: 'b1' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'x' }) } as never);
    expect(res.status).toBe(403);
  });

  it('POST creates customer and normalizes type', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockResolvedValue({ id: 'c2' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'borrower' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'BORROWER' }) }));
  });

  it('POST normalizes country-code phone input to 10 digits', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockResolvedValue({ id: 'c2' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '+91 98765-43210', type: 'CASH' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ phone: '9876543210' }) }));
  });

  it('POST normalizes explicit cash type and optional fields', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockResolvedValue({ id: 'c4' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', type: 'cash', phone: '9876543210', address: 'A1' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'CASH', address: 'A1' }) }));
  });

  it('POST rejects invalid type', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'x' }) } as never);
    expect(res.status).toBe(400);

    const payload = await res.json();
    expect(payload.error).toBe('Failed to save customer');
  });

  it('POST requires customer name when phone is valid', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', type: 'CASH' }) } as never);
    expect(res.status).toBe(400);

    const payload = await res.json();
    expect(payload.error).toBe(UI_STRINGS.dashboardSeller.customers.customerNameRequired);
  });

  it('POST rejects duplicate phone number for seller', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValue({ id: 'c1' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210' }) } as never);
    expect(res.status).toBe(409);
    expect(create).not.toHaveBeenCalled();
  });

  it('POST handles server error', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never);
    expect(res.status).toBe(500);
  });
});
