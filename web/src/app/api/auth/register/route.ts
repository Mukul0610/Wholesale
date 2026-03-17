import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
    try {
        const { email, password, name, role, phone, address } = await request.json();

        if (!email || !password || !name || !role) {
            return NextResponse.json({ error: 'Email, password, name, and role are required' }, { status: 400 });
        }

        if (!['BUYER', 'SELLER'].includes(role)) {
            return NextResponse.json({ error: 'Role must be BUYER or SELLER' }, { status: 400 });
        }

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { email, password: hashedPassword, name, role, phone, address },
        });

        const token = signToken({ userId: user.id, email: user.email, role: user.role, name: user.name });

        const response = NextResponse.json({
            user: { id: user.id, email: user.email, name: user.name, role: user.role },
            token,
        });

        response.cookies.set('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Register error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
