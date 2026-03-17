import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteFromR2 } from '@/lib/r2';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                seller: { select: { id: true, name: true, phone: true, address: true } },
                category: true,
            },
        });

        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        return NextResponse.json({ product });
    } catch (error) {
        console.error('Product GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== 'SELLER') {
            return NextResponse.json({ error: 'Only sellers can update products' }, { status: 403 });
        }

        const { id } = await params;
        const product = await prisma.product.findUnique({ where: { id } });
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: 'You can only update your own products' }, { status: 403 });
        }

        const data = await request.json();
        if (data.price) data.price = parseFloat(data.price);
        if (data.minOrder) data.minOrder = parseInt(data.minOrder);
        if (data.stock) data.stock = parseInt(data.stock);

        const updated = await prisma.product.update({
            where: { id },
            data,
            include: { seller: { select: { id: true, name: true } }, category: true },
        });

        return NextResponse.json({ product: updated });
    } catch (error) {
        console.error('Product PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== 'SELLER') {
            return NextResponse.json({ error: 'Only sellers can delete products' }, { status: 403 });
        }

        const { id } = await params;
        const product = await prisma.product.findUnique({ where: { id } });
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: 'You can only delete your own products' }, { status: 403 });
        }

        // Clean up R2 image if present
        if (product.image) {
            try {
                await deleteFromR2(product.image);
            } catch (r2Err) {
                console.warn('Failed to delete R2 image (continuing with product delete):', r2Err);
            }
        }

        await prisma.product.delete({ where: { id } });
        return NextResponse.json({ message: 'Product deleted' });
    } catch (error) {
        console.error('Product DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
