import { beforeEach, describe, expect, it, vi } from 'vitest';

type MockResponse = {
  ok: boolean;
  status: number;
  statusText: string;
  text: () => Promise<string>;
};

describe('sms', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reports provider status as unconfigured by default', async () => {
    const { smsProviderStatus } = await import('./sms');

    expect(smsProviderStatus()).toEqual({ configured: false, provider: null });
  });

  it('reports provider status when twilio env vars are set', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'token-123');
    vi.stubEnv('TWILIO_FROM_NUMBER', '+10000000000');

    const { smsProviderStatus } = await import('./sms');

    expect(smsProviderStatus()).toEqual({ configured: true, provider: 'twilio' });
  });

  it('throws when trying to send with no provider configured', async () => {
    const { sendSms } = await import('./sms');

    await expect(sendSms({ to: '+911234567890', body: 'hello' })).rejects.toThrow(
      'No SMS provider configured',
    );
  });

  it('throws required env error when a configured value is blank', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'token-123');
    vi.stubEnv('TWILIO_FROM_NUMBER', '   ');

    const { sendSms } = await import('./sms');

    await expect(sendSms({ to: '+911234567890', body: 'hello' })).rejects.toThrow(
      'TWILIO_FROM_NUMBER is not set',
    );
  });

  it('sends sms through twilio on success', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'token-123');
    vi.stubEnv('TWILIO_FROM_NUMBER', '+10000000000');

    const fetchMock = vi.fn<(_: RequestInfo | URL, __?: RequestInit) => Promise<MockResponse>>();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      statusText: 'Created',
      text: async () => '',
    });
    vi.stubGlobal('fetch', fetchMock);

    const { sendSms } = await import('./sms');
    await sendSms({ to: '+911234567890', body: 'Hello from wholesale' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.twilio.com/2010-04-01/Accounts/AC123/Messages.json');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      Authorization: `Basic ${Buffer.from('AC123:token-123').toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    });

    const params = new URLSearchParams(String(init?.body));
    expect(params.get('To')).toBe('+911234567890');
    expect(params.get('From')).toBe('+10000000000');
    expect(params.get('Body')).toBe('Hello from wholesale');
  });

  it('throws with response text when twilio responds with error', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'token-123');
    vi.stubEnv('TWILIO_FROM_NUMBER', '+10000000000');

    const fetchMock = vi.fn<(_: RequestInfo | URL, __?: RequestInit) => Promise<MockResponse>>();
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'bad auth',
    });
    vi.stubGlobal('fetch', fetchMock);

    const { sendSms } = await import('./sms');

    await expect(sendSms({ to: '+911234567890', body: 'Hello from wholesale' })).rejects.toThrow(
      'Twilio send failed (401): bad auth',
    );
  });

  it('falls back to status text when reading error body fails', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'token-123');
    vi.stubEnv('TWILIO_FROM_NUMBER', '+10000000000');

    const fetchMock = vi.fn<(_: RequestInfo | URL, __?: RequestInit) => Promise<MockResponse>>();
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Server Error',
      text: async () => {
        throw new Error('read failed');
      },
    });
    vi.stubGlobal('fetch', fetchMock);

    const { sendSms } = await import('./sms');

    await expect(sendSms({ to: '+911234567890', body: 'Hello from wholesale' })).rejects.toThrow(
      'Twilio send failed (500): Server Error',
    );
  });
});
