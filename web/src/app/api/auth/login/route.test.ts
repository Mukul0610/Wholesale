import { describe, it, expect, vi, beforeEach } from 'vitest';

const findUnique = vi.fn();
const signToken = vi.fn();
const normalizePhone = vi.fn();
const bcryptCompare = vi.fn();

vi.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique } } }));
vi.mock('@/lib/auth', () => ({ signToken }));
vi.mock('@/lib/phoneOtp', () => ({ normalizePhone }));
vi.mock('bcryptjs', () => ({ default: { compare: (...args: unknown[]) => bcryptCompare(...args) } }));

describe('api/auth/login POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    normalizePhone.mockImplementation((v: string) => `+91${v}`);
    signToken.mockReturnValue('tok-login');
    bcryptCompare.mockResolvedValue(true);
  });

  it('validates required fields', async () => {
    const { POST } = await import('./route');
    const req = { json: vi.fn().mockResolvedValue({ phone: '', password: '' }) } as never;

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 when password is too short', async () => {
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: '123' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 400 when normalized phone is invalid', async () => {
    normalizePhone.mockReturnValue('');
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: '123456' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown account', async () => {
    findUnique.mockResolvedValue(null);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: '123456' }) } as never);
    expect(res.status).toBe(404);
  });

  it('returns 401 for invalid password', async () => {
    findUnique.mockResolvedValue({ id: 'u1', email: null, phone: '+919876543210', role: 'BUYER', name: 'Buyer', password: 'hashed' });
    bcryptCompare.mockResolvedValue(false);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: 'wrongpw' }) } as never);
    expect(res.status).toBe(401);
  });

  it('returns token and sets cookie for valid login', async () => {
    findUnique.mockResolvedValue({ id: 'u1', email: null, phone: '+919876543210', role: 'BUYER', name: 'Buyer', password: 'hashed', storeDisplayName: null });
    bcryptCompare.mockResolvedValue(true);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: '123456' }) } as never);
    expect(res.status).toBe(200);
    expect(signToken).toHaveBeenCalled();
    expect(res.headers.get('set-cookie') || '').toContain('token=tok-login');
  });

  it('returns 500 on unhandled error', async () => {
    findUnique.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '9876543210', password: '123456' }) } as never);
    expect(res.status).toBe(500);
  });
});
