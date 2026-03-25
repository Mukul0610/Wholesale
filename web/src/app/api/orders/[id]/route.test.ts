import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const findUnique = vi.fn();
const update = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({ prisma: { order: { findUnique, update } } }));

describe('api/orders/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET returns 401 when unauthorized', async () => {
    getAuthUser.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(401);
  });

  it('GET returns 404 when order missing', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER' });
    findUnique.mockResolvedValue(null);
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(404);
  });

  it('GET returns order payload', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER' });
    findUnique.mockResolvedValue({ id: 'o1' });
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(200);
  });

  it('GET returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER' });
    findUnique.mockRejectedValue(new Error('boom'));
    const { GET } = await import('./route');
    const res = await GET({} as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(500);
  });

  it('PUT validates seller role and status', async () => {
    const { PUT } = await import('./route');
    getAuthUser.mockResolvedValue({ userId: 'u1', role: 'BUYER' });
    let res = await PUT({ json: vi.fn().mockResolvedValue({ status: 'CONFIRMED' }) } as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(403);

    getAuthUser.mockResolvedValue({ userId: 's1', role: 'SELLER' });
    res = await PUT({ json: vi.fn().mockResolvedValue({ status: 'INVALID' }) } as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(400);
  });

  it('PUT updates valid status', async () => {
    getAuthUser.mockResolvedValue({ userId: 's1', role: 'SELLER' });
    update.mockResolvedValue({ id: 'o1', status: 'SHIPPED' });
    const { PUT } = await import('./route');

    const res = await PUT({ json: vi.fn().mockResolvedValue({ status: 'SHIPPED' }) } as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'o1' }, data: { status: 'SHIPPED' } }));
  });

  it('PUT returns 500 on unexpected errors', async () => {
    getAuthUser.mockResolvedValue({ userId: 's1', role: 'SELLER' });
    update.mockRejectedValue(new Error('boom'));
    const { PUT } = await import('./route');

    const res = await PUT({ json: vi.fn().mockResolvedValue({ status: 'CONFIRMED' }) } as never, { params: Promise.resolve({ id: 'o1' }) });
    expect(res.status).toBe(500);
  });
});
