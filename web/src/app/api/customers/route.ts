import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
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

type CustomerInput = {
    name: string;
    phone: string | null;
    address: string | null;
    type: 'CASH' | 'BORROWER';
    photoUrl: string | null;
};

function parseCustomerInput(body: unknown): CustomerInput {
    const source = (typeof body === 'object' && body !== null) ? body as Record<string, unknown> : {};
    const name = typeof source.name === 'string' ? source.name.trim() : '';
    const phone = normalizePhone(source.phone);
    const address = typeof source.address === 'string' ? source.address.trim() : '';
    const photoUrl = typeof source.photoUrl === 'string' ? source.photoUrl.trim() : '';

    return {
        name,
        phone: phone || null,
        address: address || null,
        type: normalizeCustomerType(source.type),
        photoUrl: photoUrl || null,
    };
}

export async function GET(): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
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

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create customers' }, { status: 403 });
        }

        const input = parseCustomerInput(await request.json());

        if (!input.name) {
            return NextResponse.json({ error: 'Customer name is required' }, { status: 400 });
        }

        const customer = await prisma.customer.create({
            data: {
                sellerId: user.userId,
                name: input.name,
                phone: input.phone,
                address: input.address,
                type: input.type,
                photoUrl: input.photoUrl,
            },
        });

        return NextResponse.json({ customer }, { status: 201 });
    } catch (error) {
        logger.error('Customers POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
