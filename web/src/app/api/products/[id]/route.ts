import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteFromR2 } from '@/lib/r2';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, PRICE_MODES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.products.byId');

function parseOptionalFloat(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const n = typeof value === 'number' ? value : parseFloat(String(value));
    return Number.isFinite(n) ? n : undefined;
}

function parseOptionalInt(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const n = typeof value === 'number' ? value : parseInt(String(value), 10);
    return Number.isFinite(n) ? n : undefined;
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .filter((v) => typeof v === 'string' && v.trim().length > 0)
        .map((v) => String(v).trim());
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await getAuthUser();
        const { id } = await params;
        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                seller: { select: { id: true, name: true, phone: true, address: true, storePublic: true } },
                category: true,
                variants: true,
            },
        });

        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        if (user?.role === ROLES.SELLER) {
            return NextResponse.json({ product });
        }

        const viewerPhone = typeof user?.phone === 'string' && user.phone.trim().length > 0 ? user.phone.trim() : null;
        const isPublic = Boolean(product.seller?.storePublic);
        let accessType: 'CASH' | 'BORROWER' | null = null;

        if (!isPublic && user?.role === ROLES.BUYER && viewerPhone) {
            const access = await prisma.customer.findFirst({
                where: { sellerId: product.sellerId, phone: viewerPhone },
                select: { type: true },
            });
            if (access) accessType = access.type === CUSTOMER_TYPES.BORROWER ? CUSTOMER_TYPES.BORROWER : CUSTOMER_TYPES.CASH;
        }

        const canSee = isPublic || Boolean(accessType);
        const effectivePrice = canSee
            ? isPublic
                ? product.price
                : product.price + (accessType === CUSTOMER_TYPES.BORROWER ? (product.profitBorrow ?? 0) : (product.profitCash ?? 0))
            : 0;

        return NextResponse.json({
            product: {
                ...product,
                price: canSee ? effectivePrice : 0,
                priceVisible: canSee,
                priceMode: isPublic ? PRICE_MODES.BASE : accessType,
            },
        });
    } catch (error) {
        logger.error('Product GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can update products' }, { status: 403 });
        }

        const { id } = await params;
        const product = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: 'You can only update your own products' }, { status: 403 });
        }

        const data = await request.json();

        const images = asStringArray(data.images);
        const primaryImage = typeof data.image === 'string' && data.image.trim() ? data.image.trim() : (images[0] || null);

        const variantList: Array<{ name: string; stock?: number; image?: string | null; sizes?: string[] }> = Array.isArray(data.variants)
            ? data.variants
                .filter((v: unknown) => v && typeof v === 'object')
                .map((v: unknown) => ({
                    name: String((v as { name?: unknown }).name || '').trim(),
                    stock: parseOptionalInt((v as { stock?: unknown }).stock) ?? 0,
                    image: typeof (v as { image?: unknown }).image === 'string' ? String((v as { image?: unknown }).image).trim() : null,
                    sizes: asStringArray((v as { sizes?: unknown }).sizes),
                }))
                .filter((variant: { name: string }) => variant.name.length > 0)
            : [];

        const updateData = {
            name: typeof data.name === 'string' ? data.name : undefined,
            sku: typeof data.sku === 'string' && data.sku.trim() ? data.sku.trim() : data.sku === null ? null : undefined,
            description: typeof data.description === 'string' ? data.description : undefined,
            price: parseOptionalFloat(data.price),
            profitCash: data.profitCash === null ? null : (parseOptionalFloat(data.profitCash) ?? undefined),
            profitBorrow: data.profitBorrow === null ? null : (parseOptionalFloat(data.profitBorrow) ?? undefined),
            minOrder: parseOptionalInt(data.minOrder),
            unit: typeof data.unit === 'string' && data.unit.trim() ? data.unit.trim() : undefined,
            stock: parseOptionalInt(data.stock),
            image: primaryImage,
            images: Array.isArray(data.images) ? images : undefined,
            categoryId: typeof data.categoryId === 'string' ? data.categoryId : undefined,
            material: typeof data.material === 'string' && data.material.trim() ? data.material.trim() : data.material === null ? null : undefined,
            soleType: typeof data.soleType === 'string' && data.soleType.trim() ? data.soleType.trim() : data.soleType === null ? null : undefined,
            weight: typeof data.weight === 'string' && data.weight.trim() ? data.weight.trim() : data.weight === null ? null : undefined,
            origin: typeof data.origin === 'string' && data.origin.trim() ? data.origin.trim() : data.origin === null ? null : undefined,
        };

        const updated = await prisma.$transaction(async (tx) => {
            const productUpdated = await tx.product.update({
                where: { id },
                data: {
                    ...updateData,
                    variants: data.variants
                        ? {
                            deleteMany: {},
                            create: variantList.map((v) => ({
                                name: v.name,
                                stock: v.stock ?? 0,
                                image: v.image || null,
                                sizes: v.sizes ?? [],
                            })),
                        }
                        : undefined,
                },
                include: { seller: { select: { id: true, name: true } }, category: true, variants: true },
            });
            return productUpdated;
        });

        return NextResponse.json({ product: updated });
    } catch (error) {
        logger.error('Product PUT error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can delete products' }, { status: 403 });
        }

        const { id } = await params;
        const product = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: 'You can only delete your own products' }, { status: 403 });
        }

        const urlsToDelete = new Set<string>();
        if (product.image) urlsToDelete.add(product.image);
        for (const url of product.images || []) urlsToDelete.add(url);
        for (const v of product.variants || []) {
            if (v.image) urlsToDelete.add(v.image);
        }

        await Promise.all(
            Array.from(urlsToDelete).map(async (url) => {
                try {
                    await deleteFromR2(url);
                } catch (r2Err) {
                    logger.warn('Failed to delete R2 image while deleting product', { imageUrl: url }, r2Err);
                }
            })
        );

        await prisma.product.delete({ where: { id } });
        return NextResponse.json({ message: 'Product deleted' });
    } catch (error) {
        logger.error('Product DELETE error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
