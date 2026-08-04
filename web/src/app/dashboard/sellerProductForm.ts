import type { Product } from '@/lib/types';

export type ProductVariantForm = {
    id: string;
    name: string;
    sku: string;
    targetAudience: string;
    sizeStart: string;
    sizeEnd: string;
    minOrder: string;
    unit: string;
    price: string;
    image: string;
};

export type ProductForm = {
    name: string;
    categoryId: string;
    description: string;
    images: string[];
    material: string;
    soleType: string;
    variants: ProductVariantForm[];
};

export function emptyVariantForm(): ProductVariantForm {
    return {
        id: '',
        name: '',
        sku: '',
        targetAudience: '',
        sizeStart: '',
        sizeEnd: '',
        minOrder: '1',
        unit: 'loose',
        price: '',
        image: '',
    };
}

export function emptyProductForm(): ProductForm {
    return {
        name: '',
        categoryId: '',
        description: '',
        images: [],
        material: '',
        soleType: '',
        variants: [],
    };
}

function toStringOrEmpty(value: unknown): string {
    return typeof value === 'string' ? value : '';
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
        name: toStringOrEmpty(product.name),
        categoryId: product.category?.id || '',
        description: toStringOrEmpty(product.description),
        images: Array.isArray(product.images) ? product.images : (product.image ? [product.image] : []),
        material: toStringOrEmpty(product.material),
        soleType: toStringOrEmpty(product.soleType),
        variants: Array.isArray(product.variants) && product.variants.length > 0
            ? product.variants.map((v) => ({
                id: v.id,
                name: toStringOrEmpty((v as Record<string, unknown>).name),
                sku: toStringOrEmpty((v as Record<string, unknown>).sku),
                targetAudience: toStringOrEmpty((v as Record<string, unknown>).targetAudience),
                sizeStart: toStringOrEmpty((v as Record<string, unknown>).sizeStart),
                sizeEnd: toStringOrEmpty((v as Record<string, unknown>).sizeEnd),
                minOrder: toStringOrDefaultNumber((v as Record<string, unknown>).minOrder, '1'),
                unit: toStringOrEmpty((v as Record<string, unknown>).unit) || 'loose',
                price: toStringOrDefaultNumber((v as Record<string, unknown>).price, ''),
                image: v.image || '',
            }))
            : product.sku || product.targetAudience || product.price
                ? [{
                    id: 'migrated_default',
                    name: 'Default',
                    sku: toStringOrEmpty(product.sku),
                    targetAudience: toStringOrEmpty(product.targetAudience),
                    sizeStart: toStringOrEmpty(product.sizeStart),
                    sizeEnd: toStringOrEmpty(product.sizeEnd),
                    minOrder: toStringOrDefaultNumber(product.minOrder, '1'),
                    unit: product.unit || 'loose',
                    price: toStringOrDefaultNumber(product.price, ''),
                    image: '',
                }]
                : [],
    };
}

function trimOrUndefined(value: string): string | undefined {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function parseNumberOrUndefined(value: string): number | undefined {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : undefined;
}

type VariantSavePayload = {
    name: string;
    sku: string | null;
    targetAudience: string | null;
    sizeStart: string | null;
    sizeEnd: string | null;
    minOrder: number;
    unit: string;
    price: number | undefined;
    image: string | null;
};

export function computeProductStock(form: ProductForm): number {
    return 0;
}

function buildVariantPayload(v: ProductVariantForm): VariantSavePayload {
    return {
        name: v.name.trim() || 'Default',
        sku: trimOrUndefined(v.sku) || null,
        targetAudience: trimOrUndefined(v.targetAudience) || null,
        sizeStart: trimOrUndefined(v.sizeStart) || null,
        sizeEnd: trimOrUndefined(v.sizeEnd) || null,
        minOrder: parseNumberOrUndefined(v.minOrder) ?? 1,
        unit: v.unit.trim() || 'loose',
        price: parseNumberOrUndefined(v.price),
        image: trimOrUndefined(v.image) || null,
    };
}

function buildVariantsPayload(variants: ProductVariantForm[]): VariantSavePayload[] {
    return variants.map(buildVariantPayload);
}

function stringOrNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
}

export function buildProductSavePayload(form: ProductForm): Record<string, unknown> {
    const variants = buildVariantsPayload(form.variants);

    const categoryId = stringOrNull(form.categoryId);
    const primaryImage = form.images.length > 0 ? form.images[0] : null;
    const material = stringOrNull(form.material);
    const soleType = stringOrNull(form.soleType);

    // Use first variant's data as top-level product fields for backwards compat
    const firstVariant = form.variants[0];
    const price = firstVariant ? parseNumberOrUndefined(firstVariant.price) : undefined;
    const minOrder = firstVariant ? (parseNumberOrUndefined(firstVariant.minOrder) ?? 1) : 1;
    const unit = firstVariant ? (firstVariant.unit.trim() || 'loose') : 'loose';
    const sku = firstVariant ? (trimOrUndefined(firstVariant.sku) || null) : null;
    const targetAudience = firstVariant ? (trimOrUndefined(firstVariant.targetAudience) || null) : null;
    const sizeStart = firstVariant ? (trimOrUndefined(firstVariant.sizeStart) || null) : null;
    const sizeEnd = firstVariant ? (trimOrUndefined(firstVariant.sizeEnd) || null) : null;

    return {
        name: form.name,
        sku,
        categoryId,
        description: form.description,
        minOrder,
        unit,
        price,
        images: form.images,
        image: primaryImage,
        material,
        soleType,
        targetAudience,
        sizeStart,
        sizeEnd,
        stock: 0,
        variants,
    };
}
