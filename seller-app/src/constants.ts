export const API_BASE_URL = 'http://10.0.2.2:3000';

export const STORAGE_KEYS = {
    token: 'token',
    user: 'user',
    cart: 'cart',
    logs: 'app_logs',
} as const;

export const SELLER_ROLE = 'SELLER';

export const DEFAULT_LOG_LEVEL = 'info';
export const MAX_PERSISTED_LOG_ENTRIES = 1000;