import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { consumePhoneOtp, normalizePhone } from '@/lib/phoneOtp';
import { Prisma } from '@prisma/client';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES, STORAGE_KEYS } from '@/lib/constants';

const logger = createAppLogger('api.auth.register');

export async function POST(request: NextRequest) {
    try {
        const rawBody = await request.json();
        if (rawBody?.role && ![ROLES.BUYER, ROLES.SELLER].includes(rawBody.role)) {
            return NextResponse.json({ error: 'Role must be BUYER or SELLER' }, { status: 400 });
        }

        const bodyResult = INPUT_SCHEMAS.auth.registerBody.safeParse(rawBody);
        if (!bodyResult.success) {
            return NextResponse.json({ error: 'Phone, OTP, name, and role are required' }, { status: 400 });
        }

        const { name, role, phone, address, otp } = bodyResult.data;

        const normalizedPhone = normalizePhone(phone);
        const code = otp;
        if (!normalizedPhone || !code || !name || !role) {
            return NextResponse.json({ error: 'Phone, OTP, name, and role are required' }, { status: 400 });
        }

        const otpResult = await consumePhoneOtp(normalizedPhone, code);
        if (!otpResult.ok) {
            return NextResponse.json({ error: otpResult.error }, { status: otpResult.status });
        }

        const existing = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
        if (existing) {
            return NextResponse.json({ error: 'Phone number already registered. Please login.' }, { status: 400 });
        }

        const user = await prisma.user.create({
            data: {
                name: String(name).trim(),
                role,
                phone: normalizedPhone,
                address: typeof address === 'string' && address.trim() ? address.trim() : null,
                email: null,
                password: null,
            },
        });

        const userRole = user.role === ROLES.SELLER ? ROLES.SELLER : ROLES.BUYER;
        const token = signToken({ userId: user.id, email: user.email, phone: user.phone, role: userRole, name: user.name });

        const response = NextResponse.json({
            user: { id: user.id, email: user.email, phone: user.phone, name: user.name, role: userRole },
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
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            const target = (error.meta as { target?: unknown } | undefined)?.target;
            const targets = Array.isArray(target) ? target : [];
            if (targets.includes('phone')) {
                return NextResponse.json(
                    { error: 'Phone number already registered. Please login.' },
                    { status: 400 }
                );
            }
        }

        logger.error('Register error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
