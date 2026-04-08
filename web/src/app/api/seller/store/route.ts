import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES } from '@/lib/constants';

const logger = createAppLogger('api.seller.store');

type SellerStoreProfile = {
    slug: string | null;
    displayName: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
};

function slugifyStoreName(value: string): string {
    const normalized = value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-+/g, '-');

    return normalized;
}

function isPrismaUniqueError(error: unknown): boolean {
    return Boolean(
        error &&
            typeof error === 'object' &&
            'code' in error &&
            (error as { code?: unknown }).code === 'P2002',
    );
}

function forbidden(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 403 });
}

function badRequest(message: string): NextResponse {
    return NextResponse.json({ error: message }, { status: 400 });
}

function serializeSellerStoreProfile(seller: {
    storeSlug: string | null;
    storeDisplayName: string | null;
    storeDescription: string | null;
    storeLogoUrl: string | null;
    storeBannerUrl: string | null;
} | null): SellerStoreProfile {
    if (!seller) {
        return { slug: null, displayName: null, description: null, logoUrl: null, bannerUrl: null };
    }

    return {
        slug: seller.storeSlug,
        displayName: seller.storeDisplayName,
        description: seller.storeDescription,
        logoUrl: seller.storeLogoUrl,
        bannerUrl: seller.storeBannerUrl,
    };
}

function buildStoreProfileUpdateData(params: {
    storeName: string;
    displayName?: string | null;
    description?: string | null;
    logoUrl?: string | null;
    slug: string;
}): {
    storeSlug: string;
    storeDisplayName: string;
    storeDescription: string | null;
    storeLogoUrl: string | null;
} {
    const storeName = params.storeName.trim();
    const maybeDisplayName = params.displayName?.trim();
    const displayName = (maybeDisplayName && maybeDisplayName.length > 0 ? maybeDisplayName : storeName).slice(0, 80);
    const description = params.description?.trim() || null;
    const logoUrl = params.logoUrl?.trim() || null;

    return {
        storeSlug: params.slug,
        storeDisplayName: displayName,
        storeDescription: description,
        storeLogoUrl: logoUrl,
    };
}

export async function GET(): Promise<NextResponse> {
    try {
        return await handleGet();
    } catch (error) {
        logger.error('Seller store GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
    try {
        return await handlePut(request);
    } catch (error) {
        logger.error('Seller store PUT error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

async function handleGet(): Promise<NextResponse> {
    const user = await getAuthUser();
    if (user?.role !== ROLES.SELLER) {
        return forbidden('Only sellers can view store profile');
    }

    const [seller, accessLinks] = await Promise.all([
        prisma.user.findUnique({
            where: { id: user.userId },
            select: {
                storeSlug: true,
                storeDisplayName: true,
                storeDescription: true,
                storeLogoUrl: true,
                storeBannerUrl: true,
            },
        }),
        prisma.storeAccessLink.findMany({
            where: { sellerId: user.userId },
            select: { token: true, createdAt: true, revokedAt: true },
            orderBy: { createdAt: 'desc' },
        }),
    ]);

    return NextResponse.json({
        store: serializeSellerStoreProfile(seller),
        accessLinks,
    });
}

async function handlePut(request: NextRequest): Promise<NextResponse> {
    const user = await getAuthUser();
    if (user?.role !== ROLES.SELLER) {
        return forbidden('Only sellers can update store profile');
    }

    const rawBody: unknown = await request.json();
    const parsed = INPUT_SCHEMAS.store.sellerProfilePutBody.safeParse(rawBody);
    if (!parsed.success) {
        return badRequest('Invalid store profile');
    }

    const slug = slugifyStoreName(parsed.data.storeName);
    if (!slug) {
        return badRequest('Invalid store name');
    }

    const updateData = buildStoreProfileUpdateData({
        storeName: parsed.data.storeName,
        displayName: parsed.data.displayName,
        description: parsed.data.description,
        logoUrl: parsed.data.logoUrl,
        slug,
    });

    try {
        const updated = await prisma.user.update({
            where: { id: user.userId },
            data: updateData,
            select: {
                storeSlug: true,
                storeDisplayName: true,
                storeDescription: true,
                storeLogoUrl: true,
            },
        });

        return NextResponse.json({
            store: {
                slug: updated.storeSlug,
                displayName: updated.storeDisplayName,
                description: updated.storeDescription,
                logoUrl: updated.storeLogoUrl,
            },
        });
    } catch (error) {
        if (isPrismaUniqueError(error)) {
            return NextResponse.json({ error: 'Store name already taken' }, { status: 409 });
        }
        throw error;
    }
}
