import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.orders');

type OrderInputItem = {
    productId: string;
    quantity: number;
};

type PreparedOrderItem = {
    productId: string;
    quantity: number;
    price: number;
};

function getBuyerPhone(user: Awaited<ReturnType<typeof getAuthUser>>): string | null {
    if (typeof user?.phone !== 'string') {
        return null;
    }

    const phone = user.phone.trim();
    return phone.length > 0 ? phone : null;
}

function parseOrderItems(raw: unknown): OrderInputItem[] {
    if (!Array.isArray(raw)) {
        return [];
    }

    return raw
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
            productId: String((item as { productId?: unknown }).productId || ''),
            quantity: Number((item as { quantity?: unknown }).quantity || 0),
        }))
        .filter((item) => item.productId.length > 0 && Number.isFinite(item.quantity));
}

function validateQuantity(item: OrderInputItem, product: {
    minOrder: number;
    stock: number;
    name: string;
}): NextResponse | null {
    if (item.quantity < product.minOrder) {
        return NextResponse.json(
            { error: `Minimum order for ${product.name} is ${product.minOrder}` },
            { status: 400 },
        );
    }

    if (product.stock < item.quantity) {
        return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
    }

    return null;
}

async function resolveUnitPrice(product: {
    price: number;
    seller: { storePublic: boolean };
    sellerId: string;
    profitBorrow: number | null;
    profitCash: number | null;
}, buyerPhone: string): Promise<number | NextResponse> {
    if (product.seller.storePublic) {
        return product.price;
    }

    const access = await prisma.customer.findFirst({
        where: { sellerId: product.sellerId, phone: buyerPhone },
        select: { type: true },
    });

    if (!access) {
        return NextResponse.json(
            { error: 'You don\'t have access to pricing for this seller yet.' },
            { status: 403 },
        );
    }

    const add =
        access.type === CUSTOMER_TYPES.BORROWER
            ? (product.profitBorrow ?? 0)
            : (product.profitCash ?? 0);
    return product.price + add;
}

async function buildPreparedItems(items: OrderInputItem[], buyerPhone: string): Promise<{
    total: number;
    orderItems: PreparedOrderItem[];
    error: NextResponse | null;
}> {
    let total = 0;
    const orderItems: PreparedOrderItem[] = [];

    for (const item of items) {
        const product = await prisma.product.findUnique({
            where: { id: item.productId },
            include: { seller: { select: { id: true, storePublic: true } } },
        });
        if (!product) {
            return {
                total: 0,
                orderItems: [],
                error: NextResponse.json({ error: `Product ${item.productId} not found` }, { status: 404 }),
            };
        }

        const qtyError = validateQuantity(item, product);
        if (qtyError) {
            return { total: 0, orderItems: [], error: qtyError };
        }

        const unitPrice = await resolveUnitPrice(product, buyerPhone);
        if (unitPrice instanceof NextResponse) {
            return { total: 0, orderItems: [], error: unitPrice };
        }

        const lineTotal = unitPrice * item.quantity;
        total += lineTotal;
        orderItems.push({ productId: product.id, quantity: item.quantity, price: unitPrice });
    }

    return { total, orderItems, error: null };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status');

        const where: Record<string, unknown> = {};

        if (user.role === ROLES.BUYER) {
            where.buyerId = user.userId;
        } else {
            // Seller sees orders containing their products
            where.items = { some: { product: { sellerId: user.userId } } };
        }

        if (status) where.status = status;

        const orders = await prisma.order.findMany({
            where,
            include: {
                buyer: { select: { id: true, name: true, email: true, phone: true, address: true } },
                items: {
                    include: { product: { include: { seller: { select: { id: true, name: true } } } } },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ orders });
    } catch (error) {
        logger.error('Orders GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.BUYER) {
            return NextResponse.json({ error: 'Only buyers can place orders' }, { status: 403 });
        }

        const buyerPhone = getBuyerPhone(user);
        if (!buyerPhone) {
            return NextResponse.json({ error: 'Phone number is required to place orders' }, { status: 400 });
        }

        const body = await request.json();
        const items = parseOrderItems((body as { items?: unknown }).items);
        // items: [{ productId, quantity }]

        if (items.length === 0) {
            return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
        }

        const prepared = await buildPreparedItems(items, buyerPhone);
        if (prepared.error) {
            return prepared.error;
        }

        const order = await prisma.order.create({
            data: {
                buyerId: user.userId,
                total: prepared.total,
                items: { create: prepared.orderItems },
            },
            include: {
                buyer: { select: { id: true, name: true, email: true } },
                items: { include: { product: true } },
            },
        });

        // Decrement stock
        for (const item of prepared.orderItems) {
            await prisma.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } },
            });
        }

        return NextResponse.json({ order }, { status: 201 });
    } catch (error) {
        logger.error('Orders POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
