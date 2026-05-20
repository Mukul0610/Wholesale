import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, INPUT_SCHEMAS, PRICE_MODES, ROLES, UI_STRINGS } from '@/lib/constants';
import { deleteFromR2 } from '@/lib/r2';
import { asStringArray, parseOptionalFloat, parseOptionalInt } from '../shared';

const logger = createAppLogger('api.products.byId');
const UI = UI_STRINGS.product;

type ProductVariantInput = {
    name: string;
    stock: number;
    image: string | null;
    sizes: string[];
};

type ProductUpdateData = {
    name?: string;
    sku?: string | null;
    description?: string;
    price?: number;
    profitCash?: number | null;
    profitBorrow?: number | null;
    minOrder?: number;
    unit?: string;
    stock?: number;
    image?: string | null;
    images?: string[];
    categoryId?: string;
    material?: string | null;
    soleType?: string | null;
    weight?: string | null;
    origin?: string | null;
    variants?: { deleteMany: Record<string, never>; create: ProductVariantInput[] };
};

function viewerPhoneFromUser(user: Awaited<ReturnType<typeof getAuthUser>>): string | null {
    if (typeof user?.phone !== 'string') return null;
    const t = user.phone.trim();
    return t.length > 0 ? t : null;
}

function toOptionalString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function toNullableString(value: unknown): string | null | undefined {
    if (value === null) return null;
    return toOptionalString(value);
}

function parseNullableFloat(value: unknown): number | null | undefined {
    if (value === null) return null;
    return parseOptionalFloat(value);
}

function computeEffectivePrice(params: {
    isPublic: boolean;
    accessType: 'CASH' | 'BORROWER' | null;
    price: number;
    profitBorrow: number | null;
    profitCash: number | null;
}): { canSee: boolean; effectivePrice: number } {
    const canSee = params.isPublic || Boolean(params.accessType);
    if (!canSee) return { canSee: false, effectivePrice: 0 };
    if (params.isPublic) return { canSee: true, effectivePrice: params.price };

    const add =
        params.accessType === CUSTOMER_TYPES.BORROWER
            ? (params.profitBorrow ?? 0)
            : (params.profitCash ?? 0);
    return { canSee: true, effectivePrice: params.price + add };
}

async function resolveAccessType(
    userRole: string | undefined,
    viewerPhone: string | null,
    sellerId: string,
): Promise<'CASH' | 'BORROWER' | null> {
    if (userRole !== ROLES.BUYER || !viewerPhone) return null;
    const access = await prisma.customer.findFirst({
        where: { sellerId, phone: viewerPhone },
        select: { type: true },
    });
    if (!access) return null;
    return access.type === CUSTOMER_TYPES.BORROWER ? CUSTOMER_TYPES.BORROWER : CUSTOMER_TYPES.CASH;
}

function parseImages(body: Record<string, unknown>): { image: string | undefined; images: string[] | undefined } {
    const images = Array.isArray(body.images) ? asStringArray(body.images) : undefined;
    const explicitImage = toOptionalString(body.image);
    if (explicitImage) {
        return { image: explicitImage, images };
    }
    if (images && images.length > 0) {
        return { image: images[0], images };
    }
    return { image: undefined, images };
}

function buildVariantList(variants: unknown): ProductVariantInput[] {
    if (!Array.isArray(variants)) {
        return [];
    }

    return variants
        .filter((variant) => variant && typeof variant === 'object')
        .map((variant) => ({
            name: String((variant as { name?: unknown }).name || '').trim(),
            stock: parseOptionalInt((variant as { stock?: unknown }).stock) ?? 0,
            image:
                typeof (variant as { image?: unknown }).image === 'string'
                    ? String((variant as { image?: unknown }).image).trim()
                    : null,
            sizes: asStringArray((variant as { sizes?: unknown }).sizes),
        }))
        .filter((variant) => variant.name.length > 0);
}

function buildUpdateData(
    body: Record<string, unknown>,
    images: string[] | undefined,
    primaryImage: string | undefined,
    variants: ProductVariantInput[] | undefined,
): ProductUpdateData {
    const variantsPayload = variants
        ? { deleteMany: {}, create: variants }
        : undefined;

    return {
        name: toOptionalString(body.name),
        sku: toNullableString(body.sku),
        description: toOptionalString(body.description),
        price: parseOptionalFloat(body.price),
        profitCash: parseNullableFloat(body.profitCash),
        profitBorrow: parseNullableFloat(body.profitBorrow),
        minOrder: parseOptionalInt(body.minOrder),
        unit: toOptionalString(body.unit),
        stock: parseOptionalInt(body.stock),
        image: primaryImage,
        images,
        categoryId: toOptionalString(body.categoryId),
        material: toNullableString(body.material),
        soleType: toNullableString(body.soleType),
        weight: toNullableString(body.weight),
        origin: toNullableString(body.origin),
        variants: variantsPayload,
    };
}

function collectUrlsToDelete(product: {
    image: string | null;
    images?: string[] | null;
    variants?: Array<{ image: string | null }> | null;
}): string[] {
    const urls = new Set<string>();
    if (product.image) urls.add(product.image);
    if (Array.isArray(product.images)) {
        for (const url of product.images) {
            if (url) urls.add(url);
        }
    }
    if (Array.isArray(product.variants)) {
        for (const variant of product.variants) {
            if (variant?.image) urls.add(variant.image);
        }
    }
    return Array.from(urls);
}

function parseProductId(rawId: string | undefined): string | null {
    const parsed = INPUT_SCHEMAS.product.productIdParam.safeParse(rawId);
    if (!parsed.success) return null;
    return parsed.data;
}

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const { id: rawId } = await params;
        const id = parseProductId(rawId);
        if (!id) return NextResponse.json({ error: UI.invalidId }, { status: 400 });

        const user = await getAuthUser();

        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                seller: { select: { id: true, name: true, storePublic: true } },
                category: true,
                variants: true,
            },
        });

        if (!product) return NextResponse.json({ error: UI.notFound }, { status: 404 });

        if (user?.role === ROLES.SELLER) return NextResponse.json({ product });

        const viewerPhone = viewerPhoneFromUser(user);
        const isPublic = Boolean(product.seller?.storePublic);
        const accessType = await resolveAccessType(user?.role, viewerPhone, product.sellerId);

        const visibility = computeEffectivePrice({
            isPublic,
            accessType,
            price: product.price,
            profitBorrow: product.profitBorrow,
            profitCash: product.profitCash,
        });

        const sanitized = {
            ...product,
            price: visibility.effectivePrice,
            priceVisible: visibility.canSee,
            priceMode: isPublic ? PRICE_MODES.BASE : accessType,
        };

        return NextResponse.json({ product: sanitized });
    } catch (error) {
        logger.error('Product by id GET error', undefined, error);
        return NextResponse.json({ error: UI.serverError }, { status: 500 });
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: UI.updateForbidden }, { status: 403 });
        }

        const { id: rawId } = await params;
        const id = parseProductId(rawId);
        if (!id) return NextResponse.json({ error: UI.invalidId }, { status: 400 });

        const product = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
        if (!product) {
            return NextResponse.json({ error: UI.notFound }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: UI.updateOwnOnly }, { status: 403 });
        }

        const parsedBody = INPUT_SCHEMAS.product.productUpdateBody.safeParse(await request.json());
        if (!parsedBody.success) {
            return NextResponse.json(
                { error: UI.invalidInput, details: parsedBody.error.flatten() },
                { status: 400 },
            );
        }

        const data = parsedBody.data as Record<string, unknown>;
        const imageData = parseImages(data);
        const variants = Array.isArray(data.variants) ? buildVariantList(data.variants) : undefined;
        const updateData = buildUpdateData(data, imageData.images, imageData.image, variants);

        const updated = await prisma.$transaction(async (tx) => {
            const productUpdated = await tx.product.update({
                where: { id },
                data: {
                    ...updateData,
                    variants: updateData.variants,
                },
                include: { seller: { select: { id: true, name: true } }, category: true, variants: true },
            });
            return productUpdated;
        });

        return NextResponse.json({ product: updated });
    } catch (error) {
        logger.error('Product PUT error', undefined, error);
        return NextResponse.json({ error: UI.serverError }, { status: 500 });
    }
}

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: UI.deleteForbidden }, { status: 403 });
        }

        const { id: rawId } = await params;
        const id = parseProductId(rawId);
        if (!id) return NextResponse.json({ error: UI.invalidId }, { status: 400 });

        const product = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
        if (!product) {
            return NextResponse.json({ error: UI.notFound }, { status: 404 });
        }
        if (product.sellerId !== user.userId) {
            return NextResponse.json({ error: UI.deleteOwnOnly }, { status: 403 });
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
        return NextResponse.json({ message: UI.deletedMessage });
    } catch (error) {
        logger.error('Product DELETE error', undefined, error);
        return NextResponse.json({ error: UI.serverError }, { status: 500 });
    }
}
