import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createPhoneOtp, isDevOtpReturnAllowed, normalizePhone } from '@/lib/phoneOtp';
import { sendSms, smsProviderStatus } from '@/lib/sms';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS } from '@/lib/constants';

const logger = createAppLogger('api.auth.otp.start');

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const bodyResult = INPUT_SCHEMAS.auth.otpStartBody.safeParse(await request.json());
        if (!bodyResult.success) {
            return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
        }

        const phone = normalizePhone(bodyResult.data.phone);

        if (!phone) {
            return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
        }

        const { code, expiresAt } = await createPhoneOtp(phone);

        // In production, never return the OTP. Attempt to send SMS via configured provider.
        if (process.env.NODE_ENV === 'production') {
            try {
                await sendSms({ to: phone, body: `Your WholesaleHub OTP is ${code}. It expires in 10 minutes.` });
                return NextResponse.json({ sent: true, expiresAt });
            } catch (err: unknown) {
                const status = smsProviderStatus();
                const msg = err instanceof Error ? err.message : 'SMS send failed';
                logger.error('OTP SMS send error', { phone, providerConfigured: status.configured, errorMessage: msg }, err);
                return NextResponse.json(
                    {
                        error: status.configured
                            ? 'Failed to send OTP SMS. Please try again.'
                            : 'SMS delivery not configured. Configure an SMS provider (e.g., Twilio) in env vars.',
                    },
                    { status: 500 },
                );
            }
        }

        // Development: optionally return the OTP for quick testing.
        if (isDevOtpReturnAllowed()) {
            return NextResponse.json({ sent: true, otp: code, expiresAt });
        }

        logger.info('OTP generated in development mode', { phone, expiresAt: expiresAt.toISOString() });
        return NextResponse.json({ sent: true, expiresAt });
    } catch (error) {
        logger.error('OTP start error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
