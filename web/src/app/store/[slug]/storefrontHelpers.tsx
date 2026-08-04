import { UI_STRINGS, formatUiString } from '@/lib/constants';
import type { StorefrontResponse } from '@/lib/types';

export const STOREFRONT_UI = UI_STRINGS.storefront;

export const ALL_CATEGORY = 'all';

export const SORT_KEYS = {
  nameAsc: 'name-asc',
  nameDesc: 'name-desc',
  priceAsc: 'price-asc',
  priceDesc: 'price-desc',
  stockDesc: 'stock-desc',
} as const;

export type SortKey = (typeof SORT_KEYS)[keyof typeof SORT_KEYS];
export type StoreProduct = StorefrontResponse['products'][number];
export type CategoryOption = { value: string; label: string };
export type SortOption = { value: SortKey; label: string };

export const SORT_OPTIONS: SortOption[] = [
  { value: SORT_KEYS.nameAsc, label: STOREFRONT_UI.sortNameAsc },
  { value: SORT_KEYS.nameDesc, label: STOREFRONT_UI.sortNameDesc },
  { value: SORT_KEYS.priceAsc, label: STOREFRONT_UI.sortPriceAsc },
  { value: SORT_KEYS.priceDesc, label: STOREFRONT_UI.sortPriceDesc },
  { value: SORT_KEYS.stockDesc, label: STOREFRONT_UI.sortStockDesc },
];

function getProductPreviewImage(product: { image?: string | null; images?: string[] }): string | null {
  if (typeof product.image === 'string' && product.image.trim().length > 0) {
    return product.image;
  }

  if (Array.isArray(product.images) && product.images.length > 0) {
    const first = product.images[0];
    if (typeof first === 'string' && first.trim().length > 0) {
      return first;
    }
  }

  return null;
}

export const ALL_AUDIENCE = 'all';
export const ALL_SIZE = 'all';

const AUDIENCE_LABELS: Record<string, string> = {
  GIRL_KIDS: UI_STRINGS.dashboardSeller.products.audienceGirlKids,
  BOY_KIDS: UI_STRINGS.dashboardSeller.products.audienceBoyKids,
  GIRL_ADULT: UI_STRINGS.dashboardSeller.products.audienceGirlAdult,
  BOY_ADULT: UI_STRINGS.dashboardSeller.products.audienceBoyAdult,
};

export function buildAudienceOptions(products: StoreProduct[]): CategoryOption[] {
  const options = new Set<string>();
  for (const product of products) {
    if (product.targetAudience) {
      options.add(product.targetAudience);
    }
    if (product.variants && Array.isArray(product.variants)) {
      for (const v of product.variants) {
        if (v.targetAudience) {
          options.add(v.targetAudience);
        }
      }
    }
  }

  const sorted = Array.from(options)
    .map(value => ({ value, label: AUDIENCE_LABELS[value] || value }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return [{ value: ALL_AUDIENCE, label: 'All Audiences' }, ...sorted];
}

export function buildSizeOptions(products: StoreProduct[]): CategoryOption[] {
  const options = new Set<string>();
  for (const product of products) {
    if (product.sizeStart && product.sizeEnd) {
      options.add(`${product.sizeStart} - ${product.sizeEnd}`);
    }
    if (product.variants && Array.isArray(product.variants)) {
      for (const v of product.variants) {
        if (v.sizeStart && v.sizeEnd) {
          options.add(`${v.sizeStart} - ${v.sizeEnd}`);
        } else if (v.sizes && Array.isArray(v.sizes) && v.sizes.length > 0) {
          options.add(v.sizes.join(', '));
        }
      }
    }
  }

  const sorted = Array.from(options)
    .map(value => ({ value, label: value }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return [{ value: ALL_SIZE, label: 'All Size Ranges' }, ...sorted];
}

export function matchesAudience(product: StoreProduct, selected: string): boolean {
  if (!selected || selected === ALL_AUDIENCE) return true;
  if (product.targetAudience === selected) return true;
  if (product.variants && Array.isArray(product.variants)) {
    return product.variants.some(v => v.targetAudience === selected);
  }
  return false;
}

export function matchesSize(product: StoreProduct, selected: string): boolean {
  if (!selected || selected === ALL_SIZE) return true;
  if (product.sizeStart && product.sizeEnd && `${product.sizeStart} - ${product.sizeEnd}` === selected) {
    return true;
  }
  if (product.variants && Array.isArray(product.variants)) {
    return product.variants.some(v => {
      if (v.sizeStart && v.sizeEnd && `${v.sizeStart} - ${v.sizeEnd}` === selected) return true;
      if (v.sizes && Array.isArray(v.sizes) && v.sizes.length > 0 && v.sizes.join(', ') === selected) return true;
      return false;
    });
  }
  return false;
}

function comparePrice(a: StoreProduct, b: StoreProduct, direction: 'asc' | 'desc'): number {
  return direction === 'asc' ? a.price - b.price : b.price - a.price;
}

export function sortProducts(products: StoreProduct[], sortKey: SortKey): StoreProduct[] {
  const sorted = [...products];
  switch (sortKey) {
    case SORT_KEYS.nameAsc:
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case SORT_KEYS.nameDesc:
      sorted.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case SORT_KEYS.priceAsc:
      sorted.sort((a, b) => comparePrice(a, b, 'asc'));
      break;
    case SORT_KEYS.priceDesc:
      sorted.sort((a, b) => comparePrice(a, b, 'desc'));
      break;
    case SORT_KEYS.stockDesc:
      sorted.sort((a, b) => b.stock - a.stock);
      break;
    default:
      break;
  }

  return sorted;
}

export function StorefrontHeader({ store }: { store: StorefrontResponse['store'] }): React.JSX.Element {
  const storeTitle = store.displayName || store.slug || store.sellerName;

  return (
    <div className="flex-between mb-3">
      <div>
        <h1 className="page-title">{storeTitle}</h1>
        {store.description && (
          <div style={{ opacity: 0.8, marginTop: '0.25rem' }}>{store.description}</div>
        )}
      </div>
    </div>
  );
}

export function StorefrontFilters(props: {
  audience: string;
  size: string;
  sortKey: SortKey;
  audienceOptions: CategoryOption[];
  sizeOptions: CategoryOption[];
  sortOptions: SortOption[];
  onAudienceChange: (value: string) => void;
  onSizeChange: (value: string) => void;
  onSortChange: (value: SortKey) => void;
}): React.JSX.Element {
  return (
    <div className="form-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
      <div className="form-group" style={{ flex: '1 1 200px' }}>
        <label className="form-label" htmlFor="storefront-audience">Target Audience</label>
        <select
          id="storefront-audience"
          className="form-select"
          value={props.audience}
          onChange={(event) => props.onAudienceChange(event.target.value)}
        >
          {props.audienceOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>
      <div className="form-group" style={{ flex: '1 1 200px' }}>
        <label className="form-label" htmlFor="storefront-size">Size Range</label>
        <select
          id="storefront-size"
          className="form-select"
          value={props.size}
          onChange={(event) => props.onSizeChange(event.target.value)}
        >
          {props.sizeOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>
      <div className="form-group" style={{ flex: '1 1 200px' }}>
        <label className="form-label" htmlFor="storefront-sort">{STOREFRONT_UI.sortLabel}</label>
        <select
          id="storefront-sort"
          className="form-select"
          value={props.sortKey}
          onChange={(event) => props.onSortChange(event.target.value as SortKey)}
        >
          {props.sortOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function StorefrontProductGrid({ products }: { products: StoreProduct[] }): React.JSX.Element {
  if (products.length === 0) {
    return <div className="alert" style={{ marginTop: '1rem' }}>{STOREFRONT_UI.noProducts}</div>;
  }

  return (
    <div className="product-grid" style={{ marginTop: '1rem' }}>
      {products.map((product) => {
        const previewImage = getProductPreviewImage(product);
        return (
          <a
            key={product.id}
            href={`/product/${encodeURIComponent(product.id)}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div className="product-card">
              {previewImage ? (
                <div className="product-card-image" style={{ padding: 0, overflow: 'hidden' }}>
                  <img
                    src={previewImage}
                    alt={product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              ) : (
                <div className="product-card-image">{product.category?.icon || STOREFRONT_UI.productFallbackIcon}</div>
              )}
              <div className="product-card-body">
                <div className="product-card-name">{product.name}</div>
                <div className="product-card-price">
                  {formatUiString(UI_STRINGS.dashboardBuyer.products.pricePerUnitTemplate, {
                    price: product.price.toLocaleString(),
                    unit: product.unit,
                  })}
                </div>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}
