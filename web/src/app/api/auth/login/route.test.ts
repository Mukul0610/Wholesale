import { describe, it, expect, vi, beforeEach } from 'vitest';

const findUnique = vi.fn();
const signToken = vi.fn();
const consumePhoneOtp = vi.fn();
const normalizePhone = vi.fn();

vi.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique } } }));
vi.mock('@/lib/auth', () => ({ signToken }));
vi.mock('@/lib/phoneOtp', () => ({ consumePhoneOtp, normalizePhone }));

describe('api/auth/login POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    normalizePhone.mockImplementation((v: string) => v);
    signToken.mockReturnValue('tok-login');
  });

  it('validates required fields', async () => {
    const { POST } = await import('./route');
    const req = { json: vi.fn().mockResolvedValue({ phone: '', otp: '' }) } as never;

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns OTP validation failure status and message', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: false, error: 'Invalid OTP', status: 401 });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: 'Invalid OTP' });
  });

  it('treats non-string otp as missing', async () => {
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1', otp: 123456 }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 400 when normalized phone is invalid', async () => {
    normalizePhone.mockReturnValue('');
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: 'abc', otp: '123456' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown account', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(404);
  });

  it('returns token and sets cookie for valid login', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue({ id: 'u1', email: null, phone: '1', role: 'BUYER', name: 'Buyer' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(200);
    expect(signToken).toHaveBeenCalled();
    expect(res.headers.get('set-cookie') || '').toContain('token=tok-login');
  });

  it('returns 500 on unhandled error', async () => {
    consumePhoneOtp.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(500);
  });
});
