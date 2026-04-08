import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { CUSTOMER_TYPES, INPUT_SCHEMAS, PRICE_MODES, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.stores.slug');

type AccessType = 'CASH' | 'BORROWER';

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

function forbidden(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 403 });
}

function badRequest(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 400 });
}

function notFound(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 404 });
}

function computePrivateStorePrice(params: {
    accessType: AccessType;
    basePrice: number;
    profitBorrow: number | null;
    profitCash: number | null;
}): number {
    const add =
        params.accessType === CUSTOMER_TYPES.BORROWER
            ? (params.profitBorrow ?? 0)
            : (params.profitCash ?? 0);
    return params.basePrice + add;
}

async function hasTokenAccess(params: { sellerId: string; token: string | null }): Promise<boolean> {
    if (!params.token) {
        return false;
    }

    const parsed = INPUT_SCHEMAS.store.storeAccessTokenQuery.safeParse(params.token);
    if (!parsed.success || !parsed.data) {
        return false;
    }

    const link = await prisma.storeAccessLink.findFirst({
        where: { sellerId: params.sellerId, token: parsed.data, revokedAt: null },
        select: { token: true },
    });

    return Boolean(link);
}

function parseStoreSlug(rawSlug: string): string | null {
    const parsed = INPUT_SCHEMAS.store.storeSlugParam.safeParse(rawSlug);
    return parsed.success ? parsed.data : null;
}

function parseStoreAccessToken(rawToken: string | null): string | null {
    if (!rawToken) {
        return null;
    }

    const parsed = INPUT_SCHEMAS.store.storeAccessTokenQuery.safeParse(rawToken);
    return parsed.success ? parsed.data : null;
}

function getViewerPhone(user: { phone?: unknown } | null): string | null {
    if (!user || typeof user.phone !== 'string') return null;
    const trimmed = user.phone.trim();
    return trimmed.length > 0 ? trimmed : null;
}

async function getViewerAccessType(params: {
    sellerId: string;
    viewerPhone: string | null;
}): Promise<AccessType | null> {
    if (!params.viewerPhone) return null;

    const access = await prisma.customer.findFirst({
        where: { sellerId: params.sellerId, phone: params.viewerPhone },
        select: { type: true },
    });

    if (access?.type === CUSTOMER_TYPES.BORROWER) return CUSTOMER_TYPES.BORROWER;
    if (access?.type === CUSTOMER_TYPES.CASH) return CUSTOMER_TYPES.CASH;
    return null;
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

function buildPublicProducts<T extends { price: number }>(
    products: T[],
): Array<T & { priceVisible: true; priceMode: string }> {
    return products.map((p) => ({ ...p, priceVisible: true, priceMode: PRICE_MODES.BASE }));
}

function buildPrivateProducts<
    T extends {
        price: number;
        profitBorrow: number | null;
        profitCash: number | null;
    },
>(params: {
    products: T[];
    accessType: AccessType | null;
    tokenAccess: boolean;
}): Array<T & { priceVisible: boolean; priceMode: string | null; price: number }> {
    return params.products.map((p) => {
        if (params.accessType) {
            return {
                ...p,
                priceVisible: true,
                price: computePrivateStorePrice({
                    accessType: params.accessType,
                    basePrice: p.price,
                    profitBorrow: p.profitBorrow,
                    profitCash: p.profitCash,
                }),
                priceMode: params.accessType,
            };
        }

        if (params.tokenAccess) {
            return {
                ...p,
                priceVisible: true,
                price: p.price,
                priceMode: PRICE_MODES.BASE,
            };
        }

        return {
            ...p,
            priceVisible: false,
            price: 0,
            priceMode: null,
        };
    });
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
    try {
        return await handleGet(request, params);
    } catch (error) {
        logger.error('Stores slug GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

async function handleGet(
    request: NextRequest,
    params: Promise<{ slug: string }>,
): Promise<NextResponse> {
    const { slug: rawSlug } = await params;
    const slug = parseStoreSlug(rawSlug);
    if (!slug) return badRequest('Invalid store');

    const user = await getAuthUser();
    const { searchParams } = new URL(request.url);
    const token = parseStoreAccessToken(searchParams.get('token'));
    const isBuyer = user?.role === ROLES.BUYER;

    if (!isBuyer && !token) {
        return forbidden('Only buyers can view stores');
    }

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

    if (seller.storePublic) {
        return NextResponse.json({ store: buildStorePayload(seller), products: buildPublicProducts(products) });
    }

    const viewerPhone = isBuyer ? getViewerPhone(user) : null;
    const accessType = isBuyer ? await getViewerAccessType({ sellerId: seller.id, viewerPhone }) : null;
    const tokenAccess = accessType ? false : await hasTokenAccess({ sellerId: seller.id, token });
    const privateProducts = buildPrivateProducts({ products, accessType, tokenAccess });

    return NextResponse.json({ store: buildStorePayload(seller), products: privateProducts });
}
