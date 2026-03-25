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
