export interface ProductVariant {
    id: string;
    name: string;
    price?: number | null;
    minOrder?: number;
    unit?: string;
    stock?: number;
    image?: string | null;
    sizes?: string[];
    sizeStart?: string | null;
    sizeEnd?: string | null;
    targetAudience?: string | null;
    sku?: string | null;
}

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    priceVisible?: boolean;
    priceMode?: 'BASE' | 'CASH' | 'BORROWER' | null;
    minOrder: number;
    unit: string;
    stock: number;
    image: string | null;
    images?: string[];
    sku?: string | null;
    material?: string | null;
    soleType?: string | null;
    targetAudience?: string | null;
    sizeStart?: string | null;
    sizeEnd?: string | null;
    category: { id: string; name: string; icon?: string };
    seller: { id: string; name: string };
    variants?: ProductVariant[];
}

export interface Category {
    id: string;
    name: string;
    icon: string;
}

export interface CartItem {
    product: Product;
    variant?: ProductVariant | null;
    cartons?: number;
    quantity: number;
    unitPrice?: number;
    minOrder?: number;
    remarks?: string;
}

export interface Order {
    id: string;
    status: string;
    total: number;
    createdAt: string;
    items: { id: string; quantity: number; price: number; product: Product }[];
}

export interface AppNavigation {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
    replace: (screen: string) => void;
    goBack?: () => void;
    addListener?: (event: 'focus', callback: () => void) => () => void;
}

export interface AuthUser {
    id: string;
    role: string;
    name: string;
    email: string | null;
    phone: string | null;
}

export interface AuthResponse {
    token: string;
    user: AuthUser;
}

export interface OtpStartResponse {
    sent?: boolean;
    otp?: string;
}

export interface OrdersResponse {
    orders: Order[];
}

export interface ProductsResponse {
    products: Product[];
}

export interface CategoriesResponse {
    categories: Category[];
}

export interface StoredUser {
    name?: string;
    email?: string;
}
