import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const category = searchParams.get('category');
        const search = searchParams.get('search');
        const sellerId = searchParams.get('sellerId');

        const where: Record<string, unknown> = {};
        if (category) where.categoryId = category;
        if (sellerId) where.sellerId = sellerId;
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }

        const products = await prisma.product.findMany({
            where,
            include: { seller: { select: { id: true, name: true } }, category: true },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ products });
    } catch (error) {
        console.error('Products GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== 'SELLER') {
            return NextResponse.json({ error: 'Only sellers can create products' }, { status: 403 });
        }

        const { name, description, price, minOrder, unit, stock, image, categoryId } = await request.json();

        if (!name || !description || !price || !categoryId) {
            return NextResponse.json({ error: 'Name, description, price, and category are required' }, { status: 400 });
        }

        const product = await prisma.product.create({
            data: {
                name, description, price: parseFloat(price), minOrder: parseInt(minOrder) || 1,
                unit: unit || 'piece', stock: parseInt(stock) || 0, image,
                sellerId: user.userId, categoryId,
            },
            include: { seller: { select: { id: true, name: true } }, category: true },
        });

        return NextResponse.json({ product }, { status: 201 });
    } catch (error) {
        console.error('Products POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
