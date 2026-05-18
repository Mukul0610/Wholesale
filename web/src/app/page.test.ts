import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UI_STRINGS } from '@/lib/constants';

const userFindMany = vi.fn();

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findMany: userFindMany,
    },
  },
}));

describe('home page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userFindMany.mockResolvedValue([
      {
        id: 's1',
        name: 'Seller One',
        storeSlug: 'seller-one',
        storeDisplayName: 'Seller One Store',
        storeDescription: 'Great products',
        storeLogoUrl: null,
        storeBannerUrl: null,
        _count: { products: 12 },
      },
    ]);
  });

  it('renders the public store directory', async () => {
    const { default: HomePage } = await import('./page');
    const html = renderToStaticMarkup(await HomePage());

    expect(html).toContain(UI_STRINGS.dashboardBuyer.stores.title);
    expect(html).toContain(UI_STRINGS.dashboardBuyer.products.lockedPriceMessage);
    expect(html).toContain('Seller One Store');
    expect(html).toContain('href="/store/seller-one"');
  });

  it('renders an empty state when no stores are available', async () => {
    userFindMany.mockResolvedValueOnce([]);

    const { default: HomePage } = await import('./page');
    const html = renderToStaticMarkup(await HomePage());

    expect(html).toContain(UI_STRINGS.dashboardBuyer.stores.emptyTitle);
  });

  it('filters stores without slugs and falls back to default labels', async () => {
    userFindMany.mockResolvedValueOnce([
      {
        id: 'skip-me',
        name: 'Hidden Seller',
        storeSlug: null,
        storeDisplayName: null,
        storeDescription: null,
        storeLogoUrl: null,
        storeBannerUrl: null,
        _count: { products: 3 },
      },
      {
        id: 's2',
        name: 'Seller Two',
        storeSlug: 'seller-two',
        storeDisplayName: null,
        storeDescription: null,
        storeLogoUrl: null,
        storeBannerUrl: null,
        _count: { products: 3 },
      },
    ]);

    const { default: HomePage } = await import('./page');
    const html = renderToStaticMarkup(await HomePage());

    expect(html).not.toContain('Hidden Seller');
    expect(html).toContain('Seller Two');
    expect(html).toContain(UI_STRINGS.dashboardBuyer.stores.defaultDescription);
    expect(html).toContain('href="/store/seller-two"');
  });
});
