import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
    const categories = [
        { name: 'Electronics', icon: '📱' },
        { name: 'Clothing & Apparel', icon: '👕' },
        { name: 'Food & Beverages', icon: '🍎' },
        { name: 'Home & Garden', icon: '🏠' },
        { name: 'Health & Beauty', icon: '💊' },
        { name: 'Sports & Outdoors', icon: '⚽' },
        { name: 'Toys & Games', icon: '🎮' },
        { name: 'Office Supplies', icon: '📎' },
        { name: 'Automotive', icon: '🚗' },
        { name: 'Industrial', icon: '🏭' },
    ];

    for (const cat of categories) {
        await prisma.category.upsert({
            where: { name: cat.name },
            update: {},
            create: cat,
        });
    }

    console.log('Seed completed: categories created');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
