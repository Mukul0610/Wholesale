import { UI_STRINGS, formatUiString } from '../../constants';
import type { CartItem, Product, ProductVariant } from '../../types';

export type PriceSortOrder = 'default' | 'asc' | 'desc';

export function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return UI_STRINGS.common.requestFailedMessage;
}

export function formatCurrency(amount: number): string {
    return formatUiString(UI_STRINGS.main.common.currencyTemplate, {
        amount: amount.toLocaleString(),
    });
}

export function formatCurrencyPerUnit(amount: number, unit: string): string {
    return formatUiString(UI_STRINGS.main.common.currencyPerUnitTemplate, {
        amount: amount.toLocaleString(),
        unit,
    });
}

export function getDefaultVariant(product: Product): ProductVariant | null {
    if (Array.isArray(product.variants) && product.variants.length > 0) {
        return product.variants[0];
    }
    return null;
}

export function getEffectivePrice(product: Product, variant?: ProductVariant | null): number {
    const targetVariant = variant ?? getDefaultVariant(product);
    if (targetVariant && typeof targetVariant.price === 'number' && Number.isFinite(targetVariant.price)) {
        return targetVariant.price;
    }
    return product.price;
}

export function getEffectiveUnit(product: Product, variant?: ProductVariant | null): string {
    const targetVariant = variant ?? getDefaultVariant(product);
    if (targetVariant && typeof targetVariant.unit === 'string' && targetVariant.unit.trim().length > 0) {
        return targetVariant.unit.trim();
    }
    return product.unit;
}

export function getEffectiveMinOrder(product: Product, variant?: ProductVariant | null): number {
    const targetVariant = variant ?? getDefaultVariant(product);
    if (targetVariant && typeof targetVariant.minOrder === 'number' && targetVariant.minOrder >= 1) {
        return Math.floor(targetVariant.minOrder);
    }
    return Math.max(1, Math.floor(product.minOrder || 1));
}

export function parseNaturalNumber(raw: string): number | null {
    const trimmed = raw.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) {
        return null;
    }
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

export function calculateCartonTotalQuantity(cartons: number, minOrder: number): number {
    const safeMin = Math.max(1, Math.floor(minOrder || 1));
    const safeCartons = Math.max(1, Math.floor(cartons || 1));
    return safeCartons * safeMin;
}

export function getCartItemKey(item: Pick<CartItem, 'product' | 'variant'>): string {
    return item.variant?.id ? `${item.product.id}::${item.variant.id}` : item.product.id;
}

export function getCartItemUnitPrice(item: CartItem): number {
    if (typeof item.unitPrice === 'number' && Number.isFinite(item.unitPrice)) {
        return item.unitPrice;
    }
    return getEffectivePrice(item.product, item.variant);
}

export function getCartItemMinOrder(item: CartItem): number {
    if (typeof item.minOrder === 'number' && item.minOrder >= 1) {
        return Math.floor(item.minOrder);
    }
    return getEffectiveMinOrder(item.product, item.variant);
}

export function getCartItemCartons(item: CartItem): number {
    if (typeof item.cartons === 'number' && item.cartons >= 1) {
        return Math.floor(item.cartons);
    }
    const minOrder = getCartItemMinOrder(item);
    return Math.max(1, Math.round(item.quantity / minOrder));
}

function parseOptionalPriceFilter(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) {
        return null;
    }
    const value = Number(trimmed);
    return Number.isFinite(value) && value >= 0 ? value : null;
}

export function filterAndSortProductsByPrice(
    products: Product[],
    minPriceInput: string,
    maxPriceInput: string,
    sortOrder: PriceSortOrder,
): Product[] {
    const minPrice = parseOptionalPriceFilter(minPriceInput);
    const maxPrice = parseOptionalPriceFilter(maxPriceInput);

    const filtered = products.filter((product) => {
        const price = getEffectivePrice(product);
        if (minPrice !== null && price < minPrice) {
            return false;
        }
        if (maxPrice !== null && price > maxPrice) {
            return false;
        }
        return true;
    });

    if (sortOrder === 'asc') {
        return [...filtered].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortOrder === 'desc') {
        return [...filtered].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return filtered;
}
