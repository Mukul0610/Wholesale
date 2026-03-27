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
    profitCash: null,
    profitBorrow: null,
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
    });
  });

  it('parseProductForm maps product fields including variants and images fallback', () => {
    const product = makeProduct({
      sku: 'SKU-1',
      profitCash: 10,
      profitBorrow: 20,
      images: undefined,
      image: 'https://example.com/primary.jpg',
      material: 'Leather',
      variants: [{ id: 'v1', name: 'Black', stock: 7, image: null, sizes: ['42'] }],
    });

    const form = parseProductForm(product);

    expect(form.name).toBe('Prod');
    expect(form.sku).toBe('SKU-1');
    expect(form.categoryId).toBe('c1');
    expect(form.price).toBe('120');
    expect(form.minOrder).toBe('2');
    expect(form.profitCash).toBe('10');
    expect(form.profitBorrow).toBe('20');
    expect(form.images).toEqual(['https://example.com/primary.jpg']);
    expect(form.material).toBe('Leather');
    expect(form.variants).toEqual([
      { id: 'v1', name: 'Black', stock: '7', image: '', sizes: ['42'] },
    ]);
  });

  it('parseProductForm applies defaults for nullable fields and prefers images[] over image', () => {
    const product = makeProduct({
      sku: null,
      category: null as unknown as Product['category'],
      minOrder: null as unknown as Product['minOrder'],
      unit: '',
      price: null as unknown as Product['price'],
      profitCash: null,
      profitBorrow: null,
      images: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
      image: 'https://example.com/primary.jpg',
      variants: undefined,
    });

    const form = parseProductForm(product);

    expect(form.sku).toBe('');
    expect(form.categoryId).toBe('');
    expect(form.minOrder).toBe('1');
    expect(form.unit).toBe('piece');
    expect(form.price).toBe('');
    expect(form.profitCash).toBe('');
    expect(form.profitBorrow).toBe('');
    expect(form.images).toEqual([
      'https://example.com/a.jpg',
      'https://example.com/b.jpg',
    ]);
    expect(form.variants).toEqual([]);
  });

  it('computeProductStock sums variant stocks and treats invalid as zero', () => {
    const base = emptyProductForm();
    expect(computeProductStock(base)).toBe(0);

    const stock = computeProductStock({
      ...base,
      variants: [
        { id: 'v1', name: 'A', stock: '2', image: '', sizes: [] },
        { id: 'v2', name: 'B', stock: 'not-a-number', image: '', sizes: [] },
        { id: 'v3', name: 'C', stock: '   ', image: '', sizes: [] },
        { id: 'v4', name: 'D', stock: '3', image: '', sizes: [] },
      ],
    });

    expect(stock).toBe(5);
  });

  it('buildProductSavePayload trims and normalizes optional fields', () => {
    const payload = buildProductSavePayload({
      ...emptyProductForm(),
      name: 'N',
      sku: '  ',
      categoryId: '',
      description: 'D',
      minOrder: '  ',
      unit: '  ',
      price: '100',
      profitCash: '',
      profitBorrow: ' 15 ',
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      material: '  ',
      soleType: 'Rubber',
      variants: [
        { id: 'tmp1', name: ' ', stock: '5', image: 'x', sizes: [] },
        { id: 'tmp2', name: 'Var', stock: '7', image: ' ', sizes: ['42'] },
      ],
    });

    expect(payload).toMatchObject({
      name: 'N',
      sku: null,
      categoryId: null,
      description: 'D',
      minOrder: 1,
      unit: 'piece',
      price: 100,
      profitCash: null,
      profitBorrow: 15,
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      image: 'https://example.com/1.jpg',
      material: null,
      soleType: 'Rubber',
      stock: 7,
      variants: [{ name: 'Var', stock: 7, image: null, sizes: ['42'] }],
    });
  });

  it('buildProductSavePayload returns null/undefined for invalid numeric fields and keeps non-empty variant images', () => {
    const payload = buildProductSavePayload({
      ...emptyProductForm(),
      name: 'N',
      sku: ' SKU ',
      categoryId: ' c1 ',
      description: 'D',
      minOrder: '2',
      unit: ' pairs ',
      price: 'abc',
      profitCash: 'nope',
      profitBorrow: '',
      images: [],
      variants: [
        { id: 'tmp1', name: 'Var', stock: '7', image: ' https://example.com/v.jpg ', sizes: [] },
      ],
    });

    expect(payload).toMatchObject({
      sku: 'SKU',
      categoryId: 'c1',
      minOrder: 2,
      unit: 'pairs',
      price: undefined,
      profitCash: null,
      profitBorrow: null,
      image: null,
      stock: 7,
      variants: [{ name: 'Var', stock: 7, image: 'https://example.com/v.jpg', sizes: [] }],
    });
  });
});
