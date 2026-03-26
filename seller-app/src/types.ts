export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    minOrder: number;
    unit: string;
    stock: number;
    image: string | null;
    category: { id: string; name: string; icon?: string };
    seller: { id: string; name: string };
}

export interface Category {
    id: string;
    name: string;
    icon: string;
}

export interface Order {
    id: string;
    status: string;
    total: number;
    createdAt: string;
    buyer: { id: string; name: string; email: string; phone?: string; address?: string };
    items: { id: string; quantity: number; price: number; product: Product }[];
}

export interface AppNavigation {
    navigate?: (screen: string, params?: Record<string, unknown>) => void;
    replace: (screen: string) => void;
    goBack?: () => void;
    addListener?: (event: 'focus', callback: () => void) => () => void;
}

export interface AuthUser {
    role: string;
    name: string;
    email: string;
}

export interface AuthResponse {
    token: string;
    user: AuthUser;
}

export interface ProductsResponse {
    products: Product[];
}

export interface CategoriesResponse {
    categories: Category[];
}

export interface OrdersResponse {
    orders: Order[];
}

export interface StoredUser {
    name?: string;
    email?: string;
}
