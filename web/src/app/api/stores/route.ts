import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAppLogger } from '@/lib/logger';

const logger = createAppLogger('api.stores');

type StoreSellerRecord = {
    id: string;
    name: string;
    storeSlug: string | null;
    storeDisplayName: string | null;
    storeDescription: string | null;
    storeLogoUrl: string | null;
    storeBannerUrl: string | null;
    _count: {
        products: number;
    };
};

export async function GET(): Promise<NextResponse> {
    try {
        const sellers = (await prisma.user.findMany({
            where: {
                storeSlug: { not: null },
            },
            select: {
                id: true,
                name: true,
                storeSlug: true,
                storeDisplayName: true,
                storeDescription: true,
                storeLogoUrl: true,
                storeBannerUrl: true,
                _count: { select: { products: true } },
            },
            orderBy: { updatedAt: 'desc' },
        })) as StoreSellerRecord[];

        const stores = sellers
            .filter((seller) => Boolean(seller.storeSlug))
            .map((seller) => ({
                sellerId: seller.id,
                sellerName: seller.name,
                slug: seller.storeSlug as string,
                displayName: seller.storeDisplayName,
                description: seller.storeDescription,
                logoUrl: seller.storeLogoUrl,
                bannerUrl: seller.storeBannerUrl,
                productsCount: seller._count.products,
            }));

        return NextResponse.json({ stores });
    } catch (error) {
        logger.error('Stores list GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
