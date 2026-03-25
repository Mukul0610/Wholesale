import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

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
        console.error('Seller settings GET error:', error);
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
        console.error('Seller settings PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
