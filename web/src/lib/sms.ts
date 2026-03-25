type SendSmsInput = {
    to: string;
    body: string;
};

function requiredEnv(name: string): string {
    const v = process.env[name];
    if (!v || !v.trim()) throw new Error(`${name} is not set`);
    return v.trim();
}

function isTwilioConfigured(): boolean {
    return Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
            process.env.TWILIO_AUTH_TOKEN &&
            process.env.TWILIO_FROM_NUMBER
    );
}

async function sendSmsTwilio(input: SendSmsInput): Promise<void> {
    const accountSid = requiredEnv('TWILIO_ACCOUNT_SID');
    const authToken = requiredEnv('TWILIO_AUTH_TOKEN');
    const from = requiredEnv('TWILIO_FROM_NUMBER');

    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;

    const form = new URLSearchParams();
    form.set('To', input.to);
    form.set('From', from);
    form.set('Body', input.body);

    const basic = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

    const res = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: form.toString(),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Twilio send failed (${res.status}): ${text || res.statusText}`);
    }
}

/**
 * Sends an SMS using the configured provider.
 * Currently supports Twilio via env vars.
 */
export async function sendSms(input: SendSmsInput): Promise<void> {
    if (isTwilioConfigured()) {
        await sendSmsTwilio(input);
        return;
    }

    throw new Error('No SMS provider configured');
}

export function smsProviderStatus(): { configured: boolean; provider: string | null } {
    if (isTwilioConfigured()) return { configured: true, provider: 'twilio' };
    return { configured: false, provider: null };
}
