import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { ROLES } from '@/lib/constants';
import { asStringArray, parseOptionalFloat, parseOptionalInt } from './shared';

const logger = createAppLogger('api.products');

function buildProductsWhere(query: {
    category: string | null;
    search: string | null;
    sellerId: string | null;
}): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    if (query.category) where.categoryId = query.category;
    if (query.sellerId) where.sellerId = query.sellerId;
    if (query.search) {
        where.OR = [
            { name: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
        ];
    }
    return where;
}

type ProductVariantInput = {
    name: string;
    stock: number;
    image: string | null;
    sizes: string[];
    sku: string | null;
    price: number | null;
    minOrder: number;
    unit: string;
    targetAudience: string | null;
    sizeStart: string | null;
    sizeEnd: string | null;
};

function buildVariantList(variants: unknown): ProductVariantInput[] {
    if (!Array.isArray(variants)) {
        return [];
    }

    return variants
        .filter((v) => v && typeof v === 'object')
        .map((v) => ({
            name: String((v as { name?: unknown }).name || '').trim(),
            stock: parseOptionalInt((v as { stock?: unknown }).stock) ?? 0,
            image:
                typeof (v as { image?: unknown }).image === 'string'
                    ? String((v as { image?: unknown }).image).trim()
                    : null,
            sizes: asStringArray((v as { sizes?: unknown }).sizes),
            sku: typeof (v as { sku?: unknown }).sku === 'string' ? String((v as { sku?: unknown }).sku).trim() || null : null,
            price: parseOptionalFloat((v as { price?: unknown }).price) ?? null,
            minOrder: parseOptionalInt((v as { minOrder?: unknown }).minOrder) ?? 1,
            unit: typeof (v as { unit?: unknown }).unit === 'string' ? String((v as { unit?: unknown }).unit).trim() || 'loose' : 'loose',
            targetAudience: typeof (v as { targetAudience?: unknown }).targetAudience === 'string' ? String((v as { targetAudience?: unknown }).targetAudience).trim() || null : null,
            sizeStart: typeof (v as { sizeStart?: unknown }).sizeStart === 'string' ? String((v as { sizeStart?: unknown }).sizeStart).trim() || null : null,
            sizeEnd: typeof (v as { sizeEnd?: unknown }).sizeEnd === 'string' ? String((v as { sizeEnd?: unknown }).sizeEnd).trim() || null : null,
        }))
        .filter((v) => v.name.length > 0);
}

type ProductCreateInput = {
    name: string;
    sku: string | null;
    description: string;
    price: number;
    minOrder: number;
    unit: string;
    stock: number;
    image: string | null;
    images: string[];
    categoryId: string;
    material: string | null;
    soleType: string | null;
    weight: string | null;
    origin: string | null;
    targetAudience: string | null;
    sizeStart: string | null;
    sizeEnd: string | null;
    variants: Array<{ name: string; stock: number; image: string | null; sizes: string[] }>;
};

function toOptionalString(value: unknown): string | null {
    if (typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

async function resolveCategoryId(categoryId: unknown): Promise<string> {
    if (typeof categoryId === 'string' && categoryId.trim().length > 0) {
        return categoryId.trim();
    }

    const uncategorized = await prisma.category.upsert({
        where: { name: 'Uncategorized' },
        update: {},
        create: { name: 'Uncategorized' },
    });
    return uncategorized.id;
}

function validateCreateBody(body: Record<string, unknown>): NextResponse | null {
    if (!body.name || !body.price) {
        return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
    }

    return null;
}

function parseRequiredPrice(price: unknown): number | NextResponse {
    const parsedPrice = parseOptionalFloat(price);
    if (parsedPrice === undefined) {
        return NextResponse.json({ error: 'Invalid price' }, { status: 400 });
    }

    return parsedPrice;
}

function parseImages(body: Record<string, unknown>): { image: string | null; images: string[] } {
    const imageList = asStringArray(body.images);
    const primaryImage =
        typeof body.image === 'string' && body.image.trim() ? body.image.trim() : (imageList[0] || null);

    return { image: primaryImage, images: imageList };
}

async function parseCreateInput(body: Record<string, unknown>): Promise<ProductCreateInput | NextResponse> {
    const requiredValidation = validateCreateBody(body);
    if (requiredValidation) {
        return requiredValidation;
    }

    const parsedPrice = parseRequiredPrice(body.price);
    if (parsedPrice instanceof NextResponse) {
        return parsedPrice;
    }

    const imageData = parseImages(body);

    return {
        name: String(body.name),
        sku: toOptionalString(body.sku),
        description: typeof body.description === 'string' ? body.description : '',
        price: parsedPrice,
        minOrder: parseOptionalInt(body.minOrder) ?? 1,
        unit: toOptionalString(body.unit) ?? 'piece',
        stock: parseOptionalInt(body.stock) ?? 0,
        image: imageData.image,
        images: imageData.images,
        categoryId: await resolveCategoryId(body.categoryId),
        material: toOptionalString(body.material),
        soleType: toOptionalString(body.soleType),
        weight: toOptionalString(body.weight),
        origin: toOptionalString(body.origin),
        targetAudience: toOptionalString(body.targetAudience),
        sizeStart: toOptionalString(body.sizeStart),
        sizeEnd: toOptionalString(body.sizeEnd),
        variants: buildVariantList(body.variants),
    };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        const { searchParams } = new URL(request.url);
        const category = searchParams.get('category');
        const search = searchParams.get('search');
        const sellerId = searchParams.get('sellerId');

        const where = buildProductsWhere({ category, search, sellerId });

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

        return NextResponse.json({ products });
    } catch (error) {
        logger.error('Products GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create products' }, { status: 403 });
        }

        const body = (await request.json()) as Record<string, unknown>;
        const parsed = await parseCreateInput(body);
        if (parsed instanceof NextResponse) {
            return parsed;
        }

        const product = await prisma.product.create({
            data: {
                name: parsed.name,
                sku: parsed.sku,
                description: parsed.description,
                price: parsed.price,
                minOrder: parsed.minOrder,
                unit: parsed.unit,
                stock: parsed.stock,
                image: parsed.image,
                images: parsed.images,
                material: parsed.material,
                soleType: parsed.soleType,
                weight: parsed.weight,
                origin: parsed.origin,
                targetAudience: parsed.targetAudience,
                sizeStart: parsed.sizeStart,
                sizeEnd: parsed.sizeEnd,
                sellerId: user.userId,
                categoryId: parsed.categoryId,
                variants: parsed.variants.length
                    ? {
                        create: parsed.variants.map((v) => ({
                            name: v.name,
                            stock: v.stock,
                            image: v.image || null,
                            sizes: v.sizes,
                            sku: v.sku,
                            price: v.price,
                            minOrder: v.minOrder,
                            unit: v.unit,
                            targetAudience: v.targetAudience,
                            sizeStart: v.sizeStart,
                            sizeEnd: v.sizeEnd,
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
