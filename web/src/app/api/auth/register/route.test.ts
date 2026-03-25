import { describe, it, expect, vi, beforeEach } from 'vitest';

const findUnique = vi.fn();
const create = vi.fn();
const signToken = vi.fn();
const consumePhoneOtp = vi.fn();
const normalizePhone = vi.fn();
const PrismaClientKnownRequestError = class extends Error {
  code: string;
  meta?: unknown;

  constructor(code: string, meta?: unknown) {
    super('prisma');
    this.code = code;
    this.meta = meta;
  }
};

vi.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique, create } } }));
vi.mock('@/lib/auth', () => ({ signToken }));
vi.mock('@/lib/phoneOtp', () => ({ consumePhoneOtp, normalizePhone }));
vi.mock('@prisma/client', () => ({ Prisma: { PrismaClientKnownRequestError } }));

describe('api/auth/register POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    normalizePhone.mockImplementation((v: string) => v);
    signToken.mockReturnValue('tok-reg');
  });

  it('validates required fields', async () => {
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({}) } as never);
    expect(res.status).toBe(400);
  });

  it('validates role', async () => {
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'ADMIN', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns OTP failure', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: false, error: 'Invalid OTP', status: 401 });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(401);
  });

  it('returns duplicate phone when pre-check finds existing user', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue({ id: 'u1' });
    const { POST } = await import('./route');
    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(400);
  });

  it('registers user and sets cookie token', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({ id: 'u2', email: null, phone: '1', role: 'BUYER', name: 'A' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie') || '').toContain('token=tok-reg');
  });

  it('stores trimmed address when provided', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({ id: 'u3', email: null, phone: '1', role: 'SELLER', name: 'A' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'SELLER', phone: '1', otp: '2', address: '  Addr  ' }) } as never);
    expect(res.status).toBe(200);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ address: 'Addr' }) }));
  });

  it('maps prisma P2002 phone conflict to 400', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(new PrismaClientKnownRequestError('P2002', { target: ['phone'] }));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 500 for non-phone P2002 conflicts', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(new PrismaClientKnownRequestError('P2002', { target: ['email'] }));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(500);
  });

  it('returns 500 when P2002 target metadata is not an array', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(new PrismaClientKnownRequestError('P2002', { target: 'phone' }));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(500);
  });

  it('returns 500 for generic errors', async () => {
    consumePhoneOtp.mockResolvedValue({ ok: true });
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ name: 'A', role: 'BUYER', phone: '1', otp: '2' }) } as never);
    expect(res.status).toBe(500);
  });
});
