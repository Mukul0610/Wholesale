import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { normalizePhone } from '@/lib/phoneOtp';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.customers');

function normalizeCustomerType(value: unknown): 'CASH' | 'BORROWER' {
    const v = typeof value === 'string' ? value.trim().toUpperCase() : '';
    return v === CUSTOMER_TYPES.BORROWER ? CUSTOMER_TYPES.BORROWER : CUSTOMER_TYPES.CASH;
}

export async function GET() {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can view customers' }, { status: 403 });
        }

        const customers = await prisma.customer.findMany({
            where: { sellerId: user.userId },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ customers });
    } catch (error) {
        logger.error('Customers GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create customers' }, { status: 403 });
        }

        const body = await request.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        const phone = normalizePhone(body?.phone);
        const address = typeof body?.address === 'string' ? body.address.trim() : '';
        const type = normalizeCustomerType(body?.type);
        const photoUrl = typeof body?.photoUrl === 'string' ? body.photoUrl.trim() : '';

        if (!name) {
            return NextResponse.json({ error: 'Customer name is required' }, { status: 400 });
        }

        const customer = await prisma.customer.create({
            data: {
                sellerId: user.userId,
                name,
                phone: phone || null,
                address: address || null,
                type,
                photoUrl: photoUrl || null,
            },
        });

        return NextResponse.json({ customer }, { status: 201 });
    } catch (error) {
        logger.error('Customers POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
