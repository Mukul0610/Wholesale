import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';

const logger = createAppLogger('api.seller.settings');

export async function GET() {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== 'SELLER') {
            return NextResponse.json({ error: 'Only sellers can view settings' }, { status: 403 });
        }

        const seller = await prisma.user.findUnique({
            where: { id: user.userId },
            select: { storePublic: true },
        });

        return NextResponse.json({ settings: { storePublic: seller?.storePublic ?? false } });
    } catch (error) {
        logger.error('Seller settings GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== 'SELLER') {
            return NextResponse.json({ error: 'Only sellers can update settings' }, { status: 403 });
        }

        const body = await request.json();
        const storePublic = Boolean(body?.storePublic);

        const updated = await prisma.user.update({
            where: { id: user.userId },
            data: { storePublic },
            select: { storePublic: true },
        });

        return NextResponse.json({ settings: updated });
    } catch (error) {
        logger.error('Seller settings PUT error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
