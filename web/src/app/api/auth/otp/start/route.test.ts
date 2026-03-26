import { describe, it, expect, vi, beforeEach } from 'vitest';

const createPhoneOtp = vi.fn();
const isDevOtpReturnAllowed = vi.fn();
const normalizePhone = vi.fn();
const sendSms = vi.fn();
const smsProviderStatus = vi.fn();

vi.mock('@/lib/phoneOtp', () => ({ createPhoneOtp, isDevOtpReturnAllowed, normalizePhone }));
vi.mock('@/lib/sms', () => ({ sendSms, smsProviderStatus }));

describe('api/auth/otp/start POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    normalizePhone.mockImplementation((v: string) => v);
    createPhoneOtp.mockResolvedValue({ code: '123456', expiresAt: new Date('2026-01-01T00:00:00.000Z') });
    smsProviderStatus.mockReturnValue({ configured: true, provider: 'twilio' });
    isDevOtpReturnAllowed.mockReturnValue(false);
  });

  it('returns 400 for missing phone', async () => {
    normalizePhone.mockReturnValue('');
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns 400 when normalized phone is invalid', async () => {
    normalizePhone.mockReturnValue('');
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: 'abc' }) } as never);
    expect(res.status).toBe(400);
  });

  it('returns dev OTP in non-production when allowed', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    isDevOtpReturnAllowed.mockReturnValue(true);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.otp).toBe('123456');
  });

  it('returns sent response without OTP in non-production when dev mode is off', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    isDevOtpReturnAllowed.mockReturnValue(false);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    const body = await res.json();
    expect(body.sent).toBe(true);
    expect(body.otp).toBeUndefined();
  });

  it('returns configured-provider error when sms send fails in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    sendSms.mockRejectedValue(new Error('twilio err'));
    smsProviderStatus.mockReturnValue({ configured: true, provider: 'twilio' });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'Failed to send OTP SMS. Please try again.' });
  });

  it('returns sent response when sms send succeeds in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    sendSms.mockResolvedValue(undefined);
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sent).toBe(true);
    expect(body.otp).toBeUndefined();
  });

  it('returns not-configured error when sms provider is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    sendSms.mockRejectedValue(new Error('sms missing'));
    smsProviderStatus.mockReturnValue({ configured: false, provider: null });
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'SMS delivery not configured. Configure an SMS provider (e.g., Twilio) in env vars.' });
  });

  it('returns 500 on unexpected top-level errors', async () => {
    createPhoneOtp.mockRejectedValue(new Error('boom'));
    const { POST } = await import('./route');

    const res = await POST({ json: vi.fn().mockResolvedValue({ phone: '1' }) } as never);
    expect(res.status).toBe(500);
  });
});
