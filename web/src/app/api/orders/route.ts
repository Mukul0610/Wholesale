import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.orders');

export async function GET(request: NextRequest) {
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

export async function POST(request: NextRequest) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.BUYER) {
            return NextResponse.json({ error: 'Only buyers can place orders' }, { status: 403 });
        }

        const buyerPhone = typeof user.phone === 'string' && user.phone.trim().length > 0 ? user.phone.trim() : null;
        if (!buyerPhone) {
            return NextResponse.json({ error: 'Phone number is required to place orders' }, { status: 400 });
        }

        const { items } = await request.json();
        // items: [{ productId, quantity }]

        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
        }

        // Fetch products and calculate total
        let total = 0;
        const orderItems: { productId: string; quantity: number; price: number }[] = [];

        for (const item of items) {
            const product = await prisma.product.findUnique({
                where: { id: item.productId },
                include: { seller: { select: { id: true, storePublic: true } } },
            });
            if (!product) {
                return NextResponse.json({ error: `Product ${item.productId} not found` }, { status: 404 });
            }
            if (item.quantity < product.minOrder) {
                return NextResponse.json({ error: `Minimum order for ${product.name} is ${product.minOrder}` }, { status: 400 });
            }
            if (product.stock < item.quantity) {
                return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
            }

            // Pricing rules:
            // - If seller store is public => base price
            // - Else only onboarded customer phones can see/order, price depends on CASH/BORROWER
            let unitPrice = product.price;
            if (!product.seller.storePublic) {
                const access = await prisma.customer.findFirst({
                    where: { sellerId: product.sellerId, phone: buyerPhone },
                    select: { type: true },
                });

                if (!access) {
                    return NextResponse.json(
                        { error: `You don't have access to pricing for this seller yet.` },
                        { status: 403 }
                    );
                }

                const add = access.type === CUSTOMER_TYPES.BORROWER ? (product.profitBorrow ?? 0) : (product.profitCash ?? 0);
                unitPrice = product.price + add;
            }

            const lineTotal = unitPrice * item.quantity;
            total += lineTotal;
            orderItems.push({ productId: product.id, quantity: item.quantity, price: unitPrice });
        }

        const order = await prisma.order.create({
            data: {
                buyerId: user.userId,
                total,
                items: { create: orderItems },
            },
            include: {
                buyer: { select: { id: true, name: true, email: true } },
                items: { include: { product: true } },
            },
        });

        // Decrement stock
        for (const item of orderItems) {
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
