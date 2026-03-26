import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const findMany = vi.fn();
const create = vi.fn();
const normalizePhone = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma: { customer: { findMany, create } } }));
vi.mock('@/lib/phoneOtp', () => ({ normalizePhone }));

describe('api/customers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    normalizePhone.mockImplementation((v: string) => v);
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

  it('POST validates name', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({}) } as never);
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

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '1', type: 'borrower' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'BORROWER' }) }));
  });

  it('POST normalizes explicit cash type and optional fields', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockResolvedValue({ id: 'c4' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', type: 'cash', address: 'A1' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'CASH', address: 'A1' }) }));
  });

  it('POST defaults invalid type to CASH', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockResolvedValue({ id: 'c3' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '1', type: 'x' }) } as never);
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'CASH' }) }));
  });

  it('POST handles server error', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    create.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'Cust' }) } as never);
    expect(res.status).toBe(500);
  });
});
