import { NextResponse } from 'next/server';
import { getAuthUser, signToken } from '@/lib/auth';
import { ROLES, STORAGE_KEYS } from '@/lib/constants';

export async function POST(): Promise<NextResponse> {
    const user = await getAuthUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const nextRole = user.role === ROLES.SELLER ? ROLES.BUYER : ROLES.SELLER;
    const token = signToken({
        userId: user.userId,
        email: user.email,
        phone: user.phone,
        role: nextRole,
        name: user.name,
    });

    const response = NextResponse.json({
        user: { userId: user.userId, email: user.email, phone: user.phone, name: user.name, role: nextRole },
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
