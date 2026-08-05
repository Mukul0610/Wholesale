/* v8 ignore file */

export type UserRole = 'BUYER' | 'SELLER';

export type CustomerType = 'CASH' | 'BORROWER';

export interface JWTPayload {
    userId: string;
    email?: string | null;
    phone?: string | null;
    role: UserRole;
    name: string;
    storeDisplayName?: string | null;
}

export interface AppUser {
    userId: string;
    email?: string | null;
    phone?: string | null;
    name: string;
    role: UserRole;
    storeDisplayName?: string | null;
}

export interface Category {
    id: string;
    name: string;
    icon?: string | null;
    _count?: { products: number };
}

export interface ProductVariant {
    id: string;
    name: string;
    stock: number;
    image: string | null;
    sizes: string[];
    sku?: string | null;
    price?: number | null;
    minOrder?: number | null;
    unit?: string | null;
    targetAudience?: string | null;
    sizeStart?: string | null;
    sizeEnd?: string | null;
}

export interface Product {
    id: string;
    name: string;
    sku?: string | null;
    description: string;
    price: number;
    minOrder: number;
    unit: string;
    stock: number;
    image: string | null;
    images?: string[];
    material?: string | null;
    soleType?: string | null;
    weight?: string | null;
    origin?: string | null;
    targetAudience?: string | null;
    sizeStart?: string | null;
    sizeEnd?: string | null;
    variants?: ProductVariant[];
    category: { id: string; name: string; icon?: string };
    seller: { id: string; name: string };
}

export interface OrderItem {
    id: string;
    quantity: number;
    price: number;
    product: Product;
}

export interface Order {
    id: string;
    status: string;
    total: number;
    createdAt: string;
    buyer: { id: string; name: string; email: string; phone?: string; address?: string };
    items: OrderItem[];
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export interface Customer {
    id: string;
    name: string;
    phone?: string | null;
    address?: string | null;
    type: CustomerType;
    photoUrl?: string | null;
    createdAt: string;
}

export interface StoreAccessLink {
    token: string;
    createdAt: string;
    revokedAt: string | null;
}

export interface StoreProfile {
    sellerId: string;
    sellerName: string;
    slug: string | null;
    displayName: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    storePublic: boolean;
}

export interface StoreDirectoryItem {
    sellerId: string;
    sellerName: string;
    slug: string;
    displayName: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    productsCount: number;
}

export interface StorefrontResponse {
    store: StoreProfile;
    products: Product[];
}

export interface ProductDetailResponse {
    product: Product;
}
