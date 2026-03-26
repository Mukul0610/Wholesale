import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAppLogger } from '@/lib/logger';

const logger = createAppLogger('api.categories');

export async function GET(): Promise<NextResponse> {
    try {
        const categories = await prisma.category.findMany({
            orderBy: { name: 'asc' },
            include: { _count: { select: { products: true } } },
        });
        return NextResponse.json({ categories });
    } catch (error) {
        logger.error('Categories GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
