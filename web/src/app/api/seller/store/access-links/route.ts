import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { ROLES } from '@/lib/constants';

const logger = createAppLogger('api.seller.store.accessLinks');

function generateToken(): string {
    // 32 chars url-safe. Simple, strong enough for access links.
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const base64 = Buffer.from(bytes).toString('base64');
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function POST(): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create access links' }, { status: 403 });
        }

        const token = generateToken();
        const created = await prisma.storeAccessLink.create({
            data: { token, sellerId: user.userId },
            select: { token: true, createdAt: true, revokedAt: true },
        });

        return NextResponse.json({ accessLink: created }, { status: 201 });
    } catch (error) {
        logger.error('Access link POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(request: Request): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can revoke access links' }, { status: 403 });
        }

        const url = new URL(request.url);
        const token = url.searchParams.get('token');
        if (!token) {
            return NextResponse.json({ error: 'Missing token' }, { status: 400 });
        }

        const updated = await prisma.storeAccessLink.updateMany({
            where: { sellerId: user.userId, token, revokedAt: null },
            data: { revokedAt: new Date() },
        });

        if (updated.count === 0) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        logger.error('Access link DELETE error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
