export const API_BASE_URL = 'http://10.0.2.2:3000';

export const API_ENDPOINTS = {
    auth: {
        login: '/api/auth/login',
        register: '/api/auth/register',
    },
    resources: {
        categories: '/api/categories',
        products: '/api/products',
        orders: '/api/orders',
    },
} as const;

export const STORAGE_KEYS = {
    token: 'token',
    user: 'user',
    cart: 'cart',
    logs: 'app_logs',
} as const;

export const ROLES = {
    BUYER: 'BUYER',
    SELLER: 'SELLER',
} as const;

export const SELLER_ROLE = ROLES.SELLER;

export const DEFAULT_LOG_LEVEL = 'info';
export const MAX_PERSISTED_LOG_ENTRIES = 1000;