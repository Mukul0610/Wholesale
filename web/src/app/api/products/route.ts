import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, PRICE_MODES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.products');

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

export async function GET(request: NextRequest) {
    try {
        const user = await getAuthUser();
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
            include: {
                seller: { select: { id: true, name: true, storePublic: true } },
                category: true,
                variants: true,
            },
            orderBy: { createdAt: 'desc' },
        });

        // Sellers see full product data.
        if (user?.role === ROLES.SELLER) {
            return NextResponse.json({ products });
        }

        // Buyers (or unauthenticated users) only see prices when allowed.
        const viewerPhone = typeof user?.phone === 'string' && user.phone.trim().length > 0 ? user.phone.trim() : null;
        const sellerIds = Array.from(new Set(products.map((p) => p.sellerId)));

        const accessBySeller = new Map<string, 'CASH' | 'BORROWER'>();
        if (user?.role === ROLES.BUYER && viewerPhone && sellerIds.length) {
            const matches = await prisma.customer.findMany({
                where: { phone: viewerPhone, sellerId: { in: sellerIds } },
                select: { sellerId: true, type: true },
            });
            for (const m of matches) {
                accessBySeller.set(m.sellerId, m.type === CUSTOMER_TYPES.BORROWER ? CUSTOMER_TYPES.BORROWER : CUSTOMER_TYPES.CASH);
            }
        }

        const sanitized = products.map((p) => {
            const isPublic = Boolean(p.seller?.storePublic);
            const accessType = accessBySeller.get(p.sellerId) || null;
            const canSee = isPublic || Boolean(accessType);

            let effectivePrice = 0;
            if (canSee) {
                if (isPublic) {
                    effectivePrice = p.price;
                } else {
                    const add = accessType === CUSTOMER_TYPES.BORROWER ? (p.profitBorrow ?? 0) : (p.profitCash ?? 0);
                    effectivePrice = p.price + add;
                }
            }

            return {
                ...p,
                price: canSee ? effectivePrice : 0,
                priceVisible: canSee,
                priceMode: isPublic ? PRICE_MODES.BASE : (accessType || null),
            };
        });

        return NextResponse.json({ products: sanitized });
    } catch (error) {
        logger.error('Products GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getAuthUser();
        if (!user || user.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create products' }, { status: 403 });
        }

        const body = await request.json();
        const {
            name,
            sku,
            description,
            price,
            profitCash,
            profitBorrow,
            minOrder,
            unit,
            stock,
            image,
            images,
            categoryId,
            material,
            soleType,
            weight,
            origin,
            variants,
        } = body;

        if (!name || !price) {
            return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
        }

        const parsedPrice = parseOptionalFloat(price);
        if (parsedPrice === undefined) {
            return NextResponse.json({ error: 'Invalid price' }, { status: 400 });
        }

        const resolvedDescription = typeof description === 'string' ? description : '';

        let resolvedCategoryId = typeof categoryId === 'string' && categoryId.trim().length > 0 ? categoryId.trim() : null;
        if (!resolvedCategoryId) {
            const uncategorized = await prisma.category.upsert({
                where: { name: 'Uncategorized' },
                update: {},
                create: { name: 'Uncategorized' },
            });
            resolvedCategoryId = uncategorized.id;
        }

        const imageList = asStringArray(images);
        const primaryImage = typeof image === 'string' && image.trim() ? image.trim() : (imageList[0] || null);

        const variantList: Array<{ name: string; stock?: number; image?: string | null; sizes?: string[] }> = Array.isArray(variants)
            ? variants
                .filter((v) => v && typeof v === 'object')
                .map((v) => ({
                    name: String((v as { name?: unknown }).name || '').trim(),
                    stock: parseOptionalInt((v as { stock?: unknown }).stock) ?? 0,
                    image: typeof (v as { image?: unknown }).image === 'string' ? String((v as { image?: unknown }).image).trim() : null,
                    sizes: asStringArray((v as { sizes?: unknown }).sizes),
                }))
                .filter((v) => v.name.length > 0)
            : [];

        const product = await prisma.product.create({
            data: {
                name,
                sku: typeof sku === 'string' && sku.trim() ? sku.trim() : null,
                description: resolvedDescription,
                price: parsedPrice,
                profitCash: parseOptionalFloat(profitCash) ?? null,
                profitBorrow: parseOptionalFloat(profitBorrow) ?? null,
                minOrder: parseOptionalInt(minOrder) ?? 1,
                unit: typeof unit === 'string' && unit.trim() ? unit.trim() : 'piece',
                stock: parseOptionalInt(stock) ?? 0,
                image: primaryImage,
                images: imageList,
                material: typeof material === 'string' && material.trim() ? material.trim() : null,
                soleType: typeof soleType === 'string' && soleType.trim() ? soleType.trim() : null,
                weight: typeof weight === 'string' && weight.trim() ? weight.trim() : null,
                origin: typeof origin === 'string' && origin.trim() ? origin.trim() : null,
                sellerId: user.userId,
                categoryId: resolvedCategoryId,
                variants: variantList.length
                    ? {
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

        return NextResponse.json({ product }, { status: 201 });
    } catch (error) {
        logger.error('Products POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
