import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { normalizePhone } from '@/lib/phoneOtp';
import bcrypt from 'bcryptjs';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES, STORAGE_KEYS } from '@/lib/constants';

const logger = createAppLogger('api.auth.login');

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const bodyResult = INPUT_SCHEMAS.auth.loginBody.safeParse(await request.json());
        if (!bodyResult.success) {
            return NextResponse.json({ error: 'Phone and Password are required' }, { status: 400 });
        }

        const { phone, password } = bodyResult.data;

        const normalizedPhone = normalizePhone(phone);
        if (!normalizedPhone || !password) {
            return NextResponse.json({ error: 'Phone and Password are required' }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
        if (!user) {
            return NextResponse.json({ error: 'Account not found. Please register first.' }, { status: 404 });
        }

        if (!user.password) {
            return NextResponse.json({ error: 'Account uses OTP login. Please reset your password or register.' }, { status: 400 });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
        }

        const role = user.role === ROLES.SELLER ? ROLES.SELLER : ROLES.BUYER;
        const token = signToken({ userId: user.id, email: user.email, phone: user.phone, role, name: user.name, storeDisplayName: user.storeDisplayName });

        const response = NextResponse.json({
            user: { id: user.id, email: user.email, phone: user.phone, name: user.name, role, storeDisplayName: user.storeDisplayName },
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
