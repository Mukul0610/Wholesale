import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';

const getAuthUser = vi.fn();
const findFirst = vi.fn();
const update = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma: { customer: { findFirst, update } } }));

describe('api/customers/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('PUT forbids non-seller users', async () => {
    getAuthUser.mockResolvedValue({ role: 'BUYER', userId: 'b1' });
    const { PUT } = await import('./route');
    const res = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(403);
  });

  it('PUT validates id and body', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    const { PUT } = await import('./route');

    const invalidId = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: '' }) },
    );
    expect(invalidId.status).toBe(400);

    findFirst.mockResolvedValueOnce({ id: 'c1' });
    const invalidBody = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '12345', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );
    expect(invalidBody.status).toBe(400);
  });

  it('PUT returns 404 if customer does not belong to seller', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValueOnce(null);
    const { PUT } = await import('./route');

    const res = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(404);
  });

  it('PUT rejects duplicate phone number across seller customers', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValueOnce({ id: 'c1' }).mockResolvedValueOnce({ id: 'c2' });
    const { PUT } = await import('./route');

    const res = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(409);
    expect(update).not.toHaveBeenCalled();
  });

  it('PUT updates customer', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValueOnce({ id: 'c1' }).mockResolvedValueOnce(null);
    update.mockResolvedValue({ id: 'c1' });
    const { PUT } = await import('./route');

    const res = await PUT(
      {
        json: vi.fn().mockResolvedValue({
          name: 'Cust Updated',
          phone: '9876543210',
          address: 'Area',
          type: 'borrower',
        }),
      } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'c1' },
      data: expect.objectContaining({
        name: 'Cust Updated',
        phone: '9876543210',
        address: 'Area',
        type: 'BORROWER',
      }),
    }));
  });

  it('PUT requires customer name when phone is valid', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValueOnce({ id: 'c1' });
    const { PUT } = await import('./route');

    const res = await PUT(
      { json: vi.fn().mockResolvedValue({ phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(400);
    const payload = await res.json();
    expect(payload.error).toBe(UI_STRINGS.dashboardSeller.customers.customerNameRequired);
  });

  it('PUT returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ role: 'SELLER', userId: 's1' });
    findFirst.mockResolvedValueOnce({ id: 'c1' }).mockRejectedValueOnce(new Error('boom'));
    const { PUT } = await import('./route');

    const res = await PUT(
      { json: vi.fn().mockResolvedValue({ name: 'Cust', phone: '9876543210', type: 'CASH' }) } as never,
      { params: Promise.resolve({ id: 'c1' }) },
    );

    expect(res.status).toBe(500);
  });
});
