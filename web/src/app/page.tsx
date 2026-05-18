import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import type { StoreDirectoryItem } from '@/lib/types';

const HOME_UI = {
  title: UI_STRINGS.dashboardBuyer.stores.title,
  subtitle: UI_STRINGS.dashboardBuyer.stores.subtitle,
  priceGateMessage: UI_STRINGS.dashboardBuyer.products.lockedPriceMessage,
  signInAction: UI_STRINGS.auth.login.submit,
};

async function getPublicStores(): Promise<StoreDirectoryItem[]> {
  const sellers = await prisma.user.findMany({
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
  });

  return sellers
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
}

export default async function HomePage(): Promise<React.JSX.Element> {
  const stores = await getPublicStores();

  return (
    <main className="container fade-in" style={{ minHeight: '100vh', paddingTop: '1rem', paddingBottom: '2rem' }}>
      <div className="card" style={{ marginBottom: '1rem', padding: '1.5rem' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{UI_STRINGS.auth.common.storeIcon}</div>
        <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>
          {HOME_UI.title}
        </h1>
        <p className="page-subtitle" style={{ marginBottom: '1rem' }}>
          {HOME_UI.subtitle}
        </p>
        <div className="alert" style={{ marginBottom: 0 }}>
          {HOME_UI.priceGateMessage}
        </div>
      </div>

      <div className="flex-between mb-3">
        <div>
          <h2 className="page-title" style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
            {HOME_UI.title}
          </h2>
          <p className="page-subtitle">{HOME_UI.subtitle}</p>
        </div>
        <Link className="btn btn-primary" href={ROUTES.login}>
          {HOME_UI.signInAction}
        </Link>
      </div>

      {stores.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏬</div>
          <p className="empty-state-text">{UI_STRINGS.dashboardBuyer.stores.emptyTitle}</p>
        </div>
      ) : (
        <div className="product-grid">
          {stores.map((store) => {
            const storeTitle = store.displayName || store.sellerName;
            const subtitle = store.description || UI_STRINGS.dashboardBuyer.stores.defaultDescription;
            const meta = formatUiString(UI_STRINGS.dashboardBuyer.stores.productsCountTemplate, {
              count: store.productsCount,
            });

            return (
              <div key={store.sellerId} className="product-card">
                <div className="product-card-image" style={{ padding: 0, overflow: 'hidden' }}>
                  {store.logoUrl ? (
                    <img
                      src={store.logoUrl}
                      alt={storeTitle}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span>🏬</span>
                  )}
                </div>
                <div className="product-card-body">
                  <div className="product-card-name">{storeTitle}</div>
                  <div className="product-card-category">@{store.slug}</div>
                  <p className="text-secondary text-sm" style={{ marginTop: '0.35rem' }}>
                    {subtitle}
                  </p>
                  <div className="product-card-meta">
                    <span>{meta}</span>
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                    <Link className="btn btn-primary btn-sm w-full" href={`/store/${encodeURIComponent(store.slug)}`}>
                      {UI_STRINGS.dashboardBuyer.stores.openStore}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}