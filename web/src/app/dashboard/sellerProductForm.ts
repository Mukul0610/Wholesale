import type { Product } from '@/lib/types';

export type ProductVariantForm = {
    id: string;
    name: string;
    stock: string;
    image: string;
    sizes: string[];
};

export type ProductForm = {
    name: string;
    sku: string;
    categoryId: string;
    description: string;

    minOrder: string;
    unit: string;

    price: string;
    profitCash: string;
    profitBorrow: string;

    images: string[];

    material: string;
    soleType: string;
    weight: string;
    origin: string;

    variants: ProductVariantForm[];
};

export function emptyProductForm(): ProductForm {
    return {
        name: '',
        sku: '',
        categoryId: '',
        description: '',
        minOrder: '1',
        unit: 'piece',
        price: '',
        profitCash: '',
        profitBorrow: '',
        images: [],
        material: '',
        soleType: '',
        weight: '',
        origin: '',
        variants: [],
    };
}

function toStringOrEmpty(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function toStringOrEmptyNumber(value: unknown): string {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    return '';
}

function toStringOrDefaultNumber(value: unknown, defaultValue: string): string {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    if (typeof value === 'string' && value.trim().length > 0) {
        return value;
    }
    return defaultValue;
}

export function parseProductForm(product: Product): ProductForm {
    return {
        name: product.name,
        sku: toStringOrEmpty(product.sku),
        categoryId: product.category?.id || '',
        description: product.description,
        minOrder: toStringOrDefaultNumber(product.minOrder, '1'),
        unit: product.unit || 'piece',
        price: toStringOrDefaultNumber(product.price, ''),
        profitCash: toStringOrEmptyNumber(product.profitCash),
        profitBorrow: toStringOrEmptyNumber(product.profitBorrow),
        images: Array.isArray(product.images) ? product.images : (product.image ? [product.image] : []),
        material: toStringOrEmpty(product.material),
        soleType: toStringOrEmpty(product.soleType),
        weight: toStringOrEmpty(product.weight),
        origin: toStringOrEmpty(product.origin),
        variants: Array.isArray(product.variants)
            ? product.variants.map((v) => ({
                id: v.id,
                name: v.name,
                stock: String(v.stock ?? 0),
                image: v.image || '',
                sizes: Array.isArray(v.sizes) ? v.sizes : [],
            }))
            : [],
    };
}

function trimOrUndefined(value: string): string | undefined {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function parseNullableNumber(value: string): number | null {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
}

function parseNumberOrUndefined(value: string): number | undefined {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : undefined;
}

type VariantSavePayload = {
    name: string;
    stock: number;
    image: string | null;
    sizes: string[];
};

export function computeProductStock(form: ProductForm): number {
    if (form.variants.length === 0) {
        return 0;
    }

    return form.variants.reduce((sum, v) => {
        const parsed = parseNumberOrUndefined(v.stock);
        return sum + (parsed ?? 0);
    }, 0);
}

function buildVariantPayload(v: ProductVariantForm): VariantSavePayload | null {
    const name = v.name.trim();
    if (name.length === 0) return null;

    return {
        name,
        stock: parseNumberOrUndefined(v.stock) ?? 0,
        image: trimOrUndefined(v.image) || null,
        sizes: v.sizes,
    };
}

function buildVariantsPayload(variants: ProductVariantForm[]): VariantSavePayload[] {
    const result: VariantSavePayload[] = [];
    for (const variant of variants) {
        const payload = buildVariantPayload(variant);
        if (payload) result.push(payload);
    }
    return result;
}

function stringOrNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
}

function stringOrDefault(value: string, fallback: string): string {
    const trimmed = value.trim();
    return trimmed.length === 0 ? fallback : trimmed;
}

function numberOrDefault(value: string, fallback: number): number {
    const parsed = parseNumberOrUndefined(value);
    return typeof parsed === 'number' ? parsed : fallback;
}

export function buildProductSavePayload(form: ProductForm): Record<string, unknown> {
    const variants = buildVariantsPayload(form.variants);
    const stock = variants.reduce((sum, v) => sum + v.stock, 0);

    const sku = stringOrNull(form.sku);
    const categoryId = stringOrNull(form.categoryId);
    const unit = stringOrDefault(form.unit, 'piece');
    const minOrder = numberOrDefault(form.minOrder, 1);
    const price = parseNumberOrUndefined(form.price);
    const profitCash = parseNullableNumber(form.profitCash);
    const profitBorrow = parseNullableNumber(form.profitBorrow);
    const primaryImage = form.images.length > 0 ? form.images[0] : null;
    const material = stringOrNull(form.material);
    const soleType = stringOrNull(form.soleType);
    const weight = stringOrNull(form.weight);
    const origin = stringOrNull(form.origin);

    return {
        name: form.name,
        sku,
        categoryId,
        description: form.description,
        minOrder,
        unit,
        price,
        profitCash,
        profitBorrow,
        images: form.images,
        image: primaryImage,
        material,
        soleType,
        weight,
        origin,
        stock,
        variants,
    };
}
