import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.stores.slug');

type StoreSeller = {
    id: string;
    name: string;
    storePublic: boolean;
    storeSlug: string | null;
    storeDisplayName: string | null;
    storeDescription: string | null;
    storeLogoUrl: string | null;
    storeBannerUrl: string | null;
};

function badRequest(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 400 });
}

function notFound(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 404 });
}

function parseStoreSlug(rawSlug: string): string | null {
    const parsed = INPUT_SCHEMAS.store.storeSlugParam.safeParse(rawSlug);
    return parsed.success ? parsed.data : null;
}

function getViewerPhone(user: { phone?: unknown } | null): string | null {
    if (!user || typeof user.phone !== 'string') return null;
    const trimmed = user.phone.trim();
    return trimmed.length > 0 ? trimmed : null;
}

async function hasAccess(params: {
    sellerId: string;
    viewerPhone: string | null;
}): Promise<boolean> {
    if (!params.viewerPhone) return false;

    const access = await prisma.customer.findFirst({
        where: { sellerId: params.sellerId, phone: params.viewerPhone },
        select: { id: true },
    });

    return Boolean(access);
}

function buildStorePayload(seller: StoreSeller): {
    sellerId: string;
    sellerName: string;
    slug: string | null;
    displayName: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    storePublic: boolean;
} {
    return {
        sellerId: seller.id,
        sellerName: seller.name,
        slug: seller.storeSlug,
        displayName: seller.storeDisplayName,
        description: seller.storeDescription,
        logoUrl: seller.storeLogoUrl,
        bannerUrl: seller.storeBannerUrl,
        storePublic: seller.storePublic,
    };
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
    void request;
    try {
        return await handleGet(params);
    } catch (error) {
        logger.error('Stores slug GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

async function handleGet(
    params: Promise<{ slug: string }>,
): Promise<NextResponse> {
    const { slug: rawSlug } = await params;
    const slug = parseStoreSlug(rawSlug);
    if (!slug) return badRequest('Invalid store');

    const user = await getAuthUser();
    const isBuyer = user?.role === ROLES.BUYER;

    const seller = await prisma.user.findFirst({
        where: { storeSlug: slug },
        select: {
            id: true,
            name: true,
            storePublic: true,
            storeSlug: true,
            storeDisplayName: true,
            storeDescription: true,
            storeLogoUrl: true,
            storeBannerUrl: true,
        },
    });

    if (!seller) {
        return notFound('Store not found');
    }

    const products = await prisma.product.findMany({
        where: { sellerId: seller.id },
        include: {
            seller: { select: { id: true, name: true, storePublic: true } },
            category: true,
            variants: true,
        },
        orderBy: { createdAt: 'desc' },
    });

    // Public stores: everyone can see products and prices
    if (seller.storePublic) {
        return NextResponse.json({ store: buildStorePayload(seller), products });
    }

    // Private stores: only onboarded customers can see products
    const viewerPhone = isBuyer ? getViewerPhone(user) : null;
    const canAccess = isBuyer ? await hasAccess({ sellerId: seller.id, viewerPhone }) : false;

    if (canAccess) {
        return NextResponse.json({ store: buildStorePayload(seller), products });
    }

    // No access: hide prices
    const hiddenProducts = products.map((p) => ({
        ...p,
        price: 0,
        priceVisible: false,
    }));

    return NextResponse.json({ store: buildStorePayload(seller), products: hiddenProducts });
}
