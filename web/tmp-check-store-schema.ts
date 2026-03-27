import { prisma } from '@/lib/prisma';

async function main(): Promise<void> {
  const links = await prisma.storeAccessLink.findMany({ take: 1 });
  const user = await prisma.user.findFirst({
    select: {
      id: true,
      storeSlug: true,
      storeDisplayName: true,
      storeDescription: true,
      storeLogoUrl: true,
      storeBannerUrl: true,
    },
  });

  console.log('OK storeAccessLink', Array.isArray(links));
  console.log('OK userStoreFields', user === null || typeof user.id === 'string');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
