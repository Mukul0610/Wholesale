import { describe, expect, it } from 'vitest';
import { buildProductSavePayload, computeProductStock, emptyProductForm, parseProductForm } from './sellerProductForm';
import type { Product } from '@/lib/types';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Prod',
    sku: null,
    description: 'desc',
    price: 120,
    minOrder: 2,
    unit: 'piece',
    stock: 10,
    image: null,
    images: [],
    material: null,
    soleType: null,
    weight: null,
    origin: null,
    variants: [],
    category: { id: 'c1', name: 'Cat', icon: 'x' },
    seller: { id: 's1', name: 'Seller' },
    ...overrides,
  };
}

describe('sellerProductForm', () => {
  it('emptyProductForm provides stable defaults', () => {
    const form = emptyProductForm();
    expect(form).toEqual({
      name: '',
      categoryId: '',
      description: '',
      images: [],
      material: '',
      soleType: '',
      variants: [],
    });
  });

  it('parseProductForm maps product fields and creates migration variant for legacy data', () => {
    const product = makeProduct({
      sku: 'SKU-1',
      images: undefined,
      image: 'https://example.com/primary.jpg',
      material: 'Leather',
      targetAudience: 'BOY_ADULT',
      variants: [],
    });

    const form = parseProductForm(product);

    expect(form.name).toBe('Prod');
    expect(form.categoryId).toBe('c1');
    expect(form.images).toEqual(['https://example.com/primary.jpg']);
    expect(form.material).toBe('Leather');
    // Legacy data should be migrated into a variant
    expect(form.variants).toHaveLength(1);
    expect(form.variants[0].sku).toBe('SKU-1');
    expect(form.variants[0].targetAudience).toBe('BOY_ADULT');
    expect(form.variants[0].price).toBe('120');
    expect(form.variants[0].minOrder).toBe('2');
  });

  it('parseProductForm applies defaults for nullable fields and prefers images[] over image', () => {
    const product = makeProduct({
      sku: null,
      category: null as unknown as Product['category'],
      minOrder: null as unknown as Product['minOrder'],
      unit: '',
      price: null as unknown as Product['price'],
      images: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
      image: 'https://example.com/primary.jpg',
      variants: undefined,
    });

    const form = parseProductForm(product);

    expect(form.categoryId).toBe('');
    expect(form.images).toEqual([
      'https://example.com/a.jpg',
      'https://example.com/b.jpg',
    ]);
    // No sku/price/targetAudience means no migration variant
    expect(form.variants).toEqual([]);
  });

  it('computeProductStock returns zero', () => {
    const base = emptyProductForm();
    expect(computeProductStock(base)).toBe(0);
  });

  it('buildProductSavePayload trims and normalizes optional fields', () => {
    const payload = buildProductSavePayload({
      ...emptyProductForm(),
      name: 'N',
      categoryId: '',
      description: 'D',
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      material: '  ',
      soleType: 'Rubber',
      variants: [
        { id: 'tmp1', name: 'v1', sku: '', targetAudience: '', sizeStart: '', sizeEnd: '', minOrder: '5', unit: 'loose', price: '100', image: 'x' },
        { id: 'tmp2', name: 'v2', sku: 'S1', targetAudience: 'BOY_KIDS', sizeStart: '6', sizeEnd: '10', minOrder: '2', unit: 'box', price: '200', image: '' },
      ],
    });

    expect(payload).toMatchObject({
      name: 'N',
      categoryId: null,
      description: 'D',
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      image: 'https://example.com/1.jpg',
      material: null,
      soleType: 'Rubber',
      // First variant data promoted to top-level
      sku: null,
      minOrder: 5,
      unit: 'loose',
      price: 100,
      stock: 0,
    });

    expect(payload.variants).toHaveLength(2);
  });

  it('buildProductSavePayload returns undefined price for invalid numeric fields', () => {
    const payload = buildProductSavePayload({
      ...emptyProductForm(),
      name: 'N',
      categoryId: ' c1 ',
      description: 'D',
      images: [],
      variants: [
        { id: 'tmp1', name: 'v3', sku: ' SKU ', targetAudience: '', sizeStart: '', sizeEnd: '', minOrder: '2', unit: ' pairs ', price: 'abc', image: ' https://example.com/v.jpg ' },
      ],
    });

    expect(payload).toMatchObject({
      sku: 'SKU',
      categoryId: 'c1',
      minOrder: 2,
      unit: 'pairs',
      price: undefined,
      image: null,
      stock: 0,
    });

    expect(payload.variants).toHaveLength(1);
  });
});
