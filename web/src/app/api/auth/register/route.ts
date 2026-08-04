import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { normalizePhone } from '@/lib/phoneOtp';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createAppLogger } from '@/lib/logger';
import { adminAuth } from '@/lib/firebase/server';
import { INPUT_SCHEMAS, ROLES, STORAGE_KEYS } from '@/lib/constants';

const logger = createAppLogger('api.auth.register');

type RegisterBody = {
    name: string;
    role: (typeof ROLES)[keyof typeof ROLES];
    phone: string;
    password?: string;
    address?: string;
    firebaseToken: string;
};

function badRequest(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 400 });
}

function parseRegisterBody(rawBody: unknown): RegisterBody | null {
    const bodyResult = INPUT_SCHEMAS.auth.registerBody.safeParse(rawBody);
    if (!bodyResult.success) {
        logger.warn('Register validation failed', { errors: bodyResult.error.format() });
        return null;
    }

    return bodyResult.data as RegisterBody;
}

function createAuthResponse(user: {
    id: string;
    email: string | null;
    phone: string | null;
    name: string;
    role: string;
    storeDisplayName?: string | null;
}, token: string): NextResponse {
    const response = NextResponse.json({
        user: { id: user.id, email: user.email, phone: user.phone, name: user.name, role: user.role, storeDisplayName: user.storeDisplayName },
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
}

function isPhoneUniqueViolation(error: unknown): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
        return false;
    }

    if (error.code !== 'P2002') {
        return false;
    }

    const target = (error.meta as { target?: unknown } | undefined)?.target;
    const targets = Array.isArray(target) ? target : [];
    return targets.includes('phone');
}

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const rawBody = await request.json();
        const body = parseRegisterBody(rawBody);
        if (!body) {
            return badRequest('Phone, OTP, name, and role are required');
        }

        const { name, role, phone, password, address, firebaseToken } = body;

        const normalizedPhone = normalizePhone(phone);
        if (!normalizedPhone || !password || !firebaseToken) {
            return badRequest('Phone, password, name, and role are required');
        }

        try {
            const decodedToken = await adminAuth.verifyIdToken(firebaseToken);
            const verifiedPhone = normalizePhone(decodedToken.phone_number || '');
            if (verifiedPhone !== normalizedPhone) {
                logger.warn('Phone mismatch', { expected: normalizedPhone, actual: verifiedPhone });
                return NextResponse.json({ error: 'Phone number mismatch with verification.' }, { status: 400 });
            }
        } catch (error) {
            logger.warn('Firebase token verification failed', { error });
            return NextResponse.json({ error: 'Invalid or expired verification token.' }, { status: 401 });
        }

        const existing = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
        if (existing) {
            return NextResponse.json({ error: 'Phone number already registered. Please login.' }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name: String(name).trim(),
                role,
                phone: normalizedPhone,
                address: typeof address === 'string' && address.trim() ? address.trim() : null,
                email: null,
                password: hashedPassword,
            },
        });

        const userRole = user.role === ROLES.SELLER ? ROLES.SELLER : ROLES.BUYER;
        const token = signToken({
            userId: user.id,
            email: user.email,
            phone: user.phone,
            role: userRole,
            name: user.name,
            storeDisplayName: null,
        });
        return createAuthResponse({ ...user, role: userRole }, token);
    } catch (error) {
        if (isPhoneUniqueViolation(error)) {
            return NextResponse.json(
                { error: 'Phone number already registered. Please login.' },
                { status: 400 },
            );
        }

        logger.error('Register error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
