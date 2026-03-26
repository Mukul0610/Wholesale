import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteFromR2 } from '@/lib/r2';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, PRICE_MODES, ROLES } from '@/lib/constants';
import { asStringArray, parseOptionalFloat, parseOptionalInt } from '../shared';

const logger = createAppLogger('api.products.byId');

function getViewerPhone(user: Awaited<ReturnType<typeof getAuthUser>>): string | null {
    if (typeof user?.phone !== 'string') {
        return null;
    }

    const trimmed = user.phone.trim();
    return trimmed.length > 0 ? trimmed : null;
}

function computeProductVisibility(params: {
    isPublic: boolean;
    accessType: 'CASH' | 'BORROWER' | null;
    price: number;
    profitBorrow: number | null;
    profitCash: number | null;
}): { canSee: boolean; effectivePrice: number } {
    const canSee = params.isPublic || Boolean(params.accessType);
    if (!canSee) {
        return { canSee: false, effectivePrice: 0 };
    }

    if (params.isPublic) {
        return { canSee: true, effectivePrice: params.price };
    }

    const add =
        params.accessType === CUSTOMER_TYPES.BORROWER
            ? (params.profitBorrow ?? 0)
            : (params.profitCash ?? 0);
    return { canSee: true, effectivePrice: params.price + add };
}

type ProductVariantInput = {
    name: string;
    stock: number;
    image: string | null;
    sizes: string[];
};

function normalizeNullableString(value: unknown): string | null | undefined {
    if (value === null) return null;
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
}

function buildVariantList(data: Record<string, unknown>): ProductVariantInput[] {
    if (!Array.isArray(data.variants)) {
        return [];
    }

    return data.variants
        .filter((v: unknown) => v && typeof v === 'object')
        .map((v: unknown) => ({
            name: String((v as { name?: unknown }).name || '').trim(),
            stock: parseOptionalInt((v as { stock?: unknown }).stock) ?? 0,
            image:
                typeof (v as { image?: unknown }).image === 'string'
                    ? String((v as { image?: unknown }).image).trim()
                    : null,
            sizes: asStringArray((v as { sizes?: unknown }).sizes),
        }))
        .filter((variant: { name: string }) => variant.name.length > 0);
}

function buildOptionalMetadata(data: Record<string, unknown>): {
    material?: string | null;
    soleType?: string | null;
    weight?: string | null;
    origin?: string | null;
} {
    return {
        material: normalizeNullableString(data.material),
        soleType: normalizeNullableString(data.soleType),
        weight: normalizeNullableString(data.weight),
        origin: normalizeNullableString(data.origin),
    };
}

function buildFinancialFields(data: Record<string, unknown>): {
    price?: number;
    profitCash?: number | null;
    profitBorrow?: number | null;
    minOrder?: number;
    stock?: number;
} {
    return {
        price: parseOptionalFloat(data.price),
        profitCash: data.profitCash === null ? null : (parseOptionalFloat(data.profitCash) ?? undefined),
        profitBorrow:
            data.profitBorrow === null
                ? null
                : (parseOptionalFloat(data.profitBorrow) ?? undefined),
        minOrder: parseOptionalInt(data.minOrder),
        stock: parseOptionalInt(data.stock),
    };
}

function buildUpdateData(data: Record<string, unknown>, images: string[], primaryImage: string | null): {
    name?: string;
    sku?: string | null;
    description?: string;
    price?: number;
    profitCash?: number | null;
    profitBorrow?: number | null;
    minOrder?: number;
    unit?: string;
    stock?: number;
    image: string | null;
    images?: string[];
    categoryId?: string;
    material?: string | null;
    soleType?: string | null;
    weight?: string | null;
    origin?: string | null;
} {
    const metadata = buildOptionalMetadata(data);
    const financials = buildFinancialFields(data);

    return {
        name: typeof data.name === 'string' ? data.name : undefined,
        sku: normalizeNullableString(data.sku),
        description: typeof data.description === 'string' ? data.description : undefined,
        ...financials,
        unit: typeof data.unit === 'string' && data.unit.trim() ? data.unit.trim() : undefined,
        image: primaryImage,
        images: Array.isArray(data.images) ? images : undefined,
        categoryId: typeof data.categoryId === 'string' ? data.categoryId : undefined,
        ...metadata,
    };
}

async function resolveAccessType(params: {
    isPublic: boolean;
    userRole: string | undefined;
    viewerPhone: string | null;
    sellerId: string;
}): Promise<'CASH' | 'BORROWER' | null> {
    if (params.isPublic || params.userRole !== ROLES.BUYER || !params.viewerPhone) {
        return null;
    }

    const access = await prisma.customer.findFirst({
        where: { sellerId: params.sellerId, phone: params.viewerPhone },
        select: { type: true },
    });
    if (!access) {
        return null;
    }

    return access.type === CUSTOMER_TYPES.BORROWER ? CUSTOMER_TYPES.BORROWER : CUSTOMER_TYPES.CASH;
}

function collectUrlsToDelete(product: {
    image: string | null;
    images: string[];
    variants: Array<{ image: string | null }>;
}): string[] {
    const urlsToDelete = new Set<string>();
    if (product.image) urlsToDelete.add(product.image);
    for (const url of product.images || []) urlsToDelete.add(url);
    for (const v of product.variants || []) {
        if (v.image) urlsToDelete.add(v.image);
    }
    return Array.from(urlsToDelete);
}

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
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

        const viewerPhone = getViewerPhone(user);
        const isPublic = Boolean(product.seller?.storePublic);
        const accessType = await resolveAccessType({
            isPublic,
            userRole: user?.role,
            viewerPhone,
            sellerId: product.sellerId,
        });

        const visibility = computeProductVisibility({
            isPublic,
            accessType,
            price: product.price,
            profitBorrow: product.profitBorrow,
            profitCash: product.profitCash,
        });

        return NextResponse.json({
            product: {
                ...product,
                price: visibility.effectivePrice,
                priceVisible: visibility.canSee,
                priceMode: isPublic ? PRICE_MODES.BASE : accessType,
            },
        });
    } catch (error) {
        logger.error('Product GET error', undefined, error);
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

        const data = (await request.json()) as Record<string, unknown>;

        const images = asStringArray(data.images);
        const primaryImage =
            typeof data.image === 'string' && data.image.trim() ? data.image.trim() : (images[0] || null);

        const variantList = buildVariantList(data);
        const updateData = buildUpdateData(data, images, primaryImage);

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

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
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

        const urlsToDelete = collectUrlsToDelete(product);

        await Promise.all(
            urlsToDelete.map(async (url) => {
                try {
                    await deleteFromR2(url);
                } catch (r2Err) {
                    logger.warn('Failed to delete R2 image while deleting product', { imageUrl: url }, r2Err);
                }
            }),
        );

        await prisma.product.delete({ where: { id } });
        return NextResponse.json({ message: 'Product deleted' });
    } catch (error) {
        logger.error('Product DELETE error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
