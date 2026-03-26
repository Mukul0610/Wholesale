import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { ORDER_STATUSES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.orders.byId');

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                buyer: { select: { id: true, name: true, email: true, phone: true, address: true } },
                items: {
                    include: { product: { include: { seller: { select: { id: true, name: true } } } } },
                },
            },
        });

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        return NextResponse.json({ order });
    } catch (error) {
        logger.error('Order GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can update order status' }, { status: 403 });
        }

        const { id } = await params;
        const { status } = await request.json();

        if (
            ![
                ORDER_STATUSES.CONFIRMED,
                ORDER_STATUSES.SHIPPED,
                ORDER_STATUSES.DELIVERED,
                ORDER_STATUSES.CANCELLED,
            ].includes(status)
        ) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        const order = await prisma.order.update({
            where: { id },
            data: { status },
            include: {
                buyer: { select: { id: true, name: true, email: true } },
                items: { include: { product: true } },
            },
        });

        return NextResponse.json({ order });
    } catch (error) {
        logger.error('Order PUT error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
