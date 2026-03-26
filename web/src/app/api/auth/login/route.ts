import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { consumePhoneOtp, normalizePhone } from '@/lib/phoneOtp';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES, STORAGE_KEYS } from '@/lib/constants';

const logger = createAppLogger('api.auth.login');

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const bodyResult = INPUT_SCHEMAS.auth.loginBody.safeParse(await request.json());
        if (!bodyResult.success) {
            return NextResponse.json({ error: 'Phone and OTP are required' }, { status: 400 });
        }

        const { phone, otp } = bodyResult.data;

        const normalizedPhone = normalizePhone(phone);
        const code = otp;
        if (!normalizedPhone || !code) {
            return NextResponse.json({ error: 'Phone and OTP are required' }, { status: 400 });
        }

        const otpResult = await consumePhoneOtp(normalizedPhone, code);
        if (!otpResult.ok) {
            return NextResponse.json({ error: otpResult.error }, { status: otpResult.status });
        }

        const user = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
        if (!user) {
            return NextResponse.json({ error: 'Account not found. Please register first.' }, { status: 404 });
        }

        const role = user.role === ROLES.SELLER ? ROLES.SELLER : ROLES.BUYER;
        const token = signToken({ userId: user.id, email: user.email, phone: user.phone, role, name: user.name });

        const response = NextResponse.json({
            user: { id: user.id, email: user.email, phone: user.phone, name: user.name, role },
            token,
        });

        response.cookies.set(STORAGE_KEYS.token, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });

        return response;
    } catch (error) {
        logger.error('Login error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
