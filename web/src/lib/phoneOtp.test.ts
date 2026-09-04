import crypto from 'crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = {
  phoneOtp: {
    create: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

describe('phoneOtp', () => {
  beforeEach(() => {
    prismaMock.phoneOtp.create.mockReset();
    prismaMock.phoneOtp.findFirst.mockReset();
    prismaMock.phoneOtp.update.mockReset();
    vi.unstubAllEnvs();
  });

  it('normalizes phone input', async () => {
    const { normalizePhone } = await import('./phoneOtp');

    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizePhone('9876543210')).toBe('+919876543210');
    expect(normalizePhone('09876543210')).toBe('+919876543210');
    expect(normalizePhone('919876543210')).toBe('+919876543210');
    expect(normalizePhone('+919876543210')).toBe('+919876543210');
    expect(normalizePhone('  999-111  ')).toBe('999111');
    expect(normalizePhone(123)).toBe('');
  });

  it('generates a 6-digit OTP code', async () => {
    const { generateOtpCode } = await import('./phoneOtp');
    const code = generateOtpCode();

    expect(code).toMatch(/^\d{6}$/);
  });

  it('creates OTP record and returns metadata', async () => {
    const { createPhoneOtp } = await import('./phoneOtp');
    prismaMock.phoneOtp.create.mockResolvedValue({ id: 'otp1' });

    const result = await createPhoneOtp('+911234567890');

    expect(result.otpId).toBe('otp1');
    expect(result.code).toHaveLength(6);
    expect(prismaMock.phoneOtp.create).toHaveBeenCalledTimes(1);
  });

  it('rejects when no valid OTP record exists', async () => {
    const { consumePhoneOtp } = await import('./phoneOtp');
    prismaMock.phoneOtp.findFirst.mockResolvedValue(null);

    await expect(consumePhoneOtp('+911234567890', '111111')).resolves.toEqual({
      ok: false,
      error: 'OTP not found or expired',
      status: 400,
    });
  });

  it('rejects when max attempts reached', async () => {
    const { consumePhoneOtp } = await import('./phoneOtp');
    prismaMock.phoneOtp.findFirst.mockResolvedValue({
      id: 'otp2',
      phone: '+911234567890',
      codeHash: 'abcd',
      attempts: 5,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });

    await expect(consumePhoneOtp('+911234567890', '111111')).resolves.toEqual({
      ok: false,
      error: 'Too many attempts. Request a new OTP.',
      status: 429,
    });
  });

  it('increments attempts when OTP does not match', async () => {
    const { consumePhoneOtp } = await import('./phoneOtp');
    prismaMock.phoneOtp.findFirst.mockResolvedValue({
      id: 'otp3',
      phone: '+911234567890',
      codeHash: 'f'.repeat(64),
      attempts: 1,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });

    await expect(consumePhoneOtp('+911234567890', '111111')).resolves.toEqual({
      ok: false,
      error: 'Invalid OTP',
      status: 401,
    });
    expect(prismaMock.phoneOtp.update).toHaveBeenCalledWith({
      where: { id: 'otp3' },
      data: { attempts: { increment: 1 } },
    });
  });

  it('marks OTP as used when code matches', async () => {
    const { consumePhoneOtp } = await import('./phoneOtp');
    const phone = '+911234567890';
    const code = '654321';
    const codeHash = crypto.createHash('sha256').update(`otp-secret-dev|${phone}|${code}`).digest('hex');

    prismaMock.phoneOtp.findFirst.mockResolvedValue({
      id: 'otp4',
      phone,
      codeHash,
      attempts: 0,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });

    await expect(consumePhoneOtp(phone, code)).resolves.toEqual({ ok: true });
    expect(prismaMock.phoneOtp.update).toHaveBeenCalledWith({
      where: { id: 'otp4' },
      data: { usedAt: expect.any(Date) },
    });
  });

  it('accepts dev OTP mode only in non-production', async () => {
    const { isDevOtpReturnAllowed } = await import('./phoneOtp');

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('OTP_DEV_MODE', 'true');
    expect(isDevOtpReturnAllowed()).toBe(true);

    vi.stubEnv('NODE_ENV', 'production');
    expect(isDevOtpReturnAllowed()).toBe(false);

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('OTP_DEV_MODE', 'off');
    expect(isDevOtpReturnAllowed()).toBe(false);
  });
});
