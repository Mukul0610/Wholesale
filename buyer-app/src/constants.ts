import { z } from 'zod';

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

export const BUYER_ROLE = ROLES.BUYER;

export const UI_STRINGS = {
    common: {
        appName: 'WholesaleHub',
        alertErrorTitle: 'Error',
    },
    auth: {
        login: {
            icon: '🛒',
            subtitle: 'Buyer App - Sign in to browse wholesale products',
            emailPlaceholder: 'Email',
            passwordPlaceholder: 'Password',
            submit: 'Sign In',
            submitting: 'Signing in...',
            registerPrompt: "Don't have an account?",
            registerAction: 'Register',
            emptyFieldsError: 'Please fill all fields',
            invalidEmailError: 'Please enter a valid email address',
            invalidPasswordError: 'Password must be at least 6 characters',
            wrongRoleError: 'This app is for buyers only. Please use the seller app.',
        },
        register: {
            title: 'Create Account',
            subtitle: 'Join as a Buyer on WholesaleHub',
            namePlaceholder: 'Full Name*',
            emailPlaceholder: 'Email*',
            passwordPlaceholder: 'Password*',
            phonePlaceholder: 'Phone (optional)',
            addressPlaceholder: 'Address (optional)',
            submit: 'Create Account',
            submitting: 'Creating...',
            loginPrompt: 'Already have an account?',
            loginAction: 'Sign In',
            requiredFieldsError: 'Please fill required fields',
            invalidEmailError: 'Please enter a valid email address',
            invalidPasswordError: 'Password must be at least 6 characters',
        },
    },
    main: {
        common: {
            currencyTemplate: '₹{amount}',
            currencyPerUnitTemplate: '₹{amount}/{unit}',
        },
        browse: {
            title: '🛍️ Browse Products',
            searchPlaceholder: '🔍 Search products...',
            allCategory: 'All',
            noProducts: 'No products found',
            addToCart: '🛒 Add to Cart',
            minTemplate: 'Min: {count}',
            stockTemplate: 'Stock: {count}',
            outOfStock: 'Out of stock',
            cartAddedTitle: 'Added',
            cartAddedTemplate: '{name} added to cart',
        },
        cart: {
            title: '🛒 Cart',
            emptyTitle: 'Your cart is empty',
            browseProducts: 'Browse Products',
            totalLabel: 'Total',
            placeOrder: 'Place Order',
            successTitle: 'Success',
            orderPlaced: 'Order placed successfully!',
            removeIcon: '🗑️',
            decrement: '−',
            increment: '+',
        },
        orders: {
            title: '📋 My Orders',
            emptyTitle: 'No orders yet',
            itemQuantityTemplate: '{name} × {quantity}',
        },
        profile: {
            fallbackName: 'User',
            roleBadge: ROLES.BUYER,
            logout: 'Logout',
            avatarIcon: '🛒',
        },
    },
} as const;

export function formatUiString(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (match, key) =>
        Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
    );
}

export const DEFAULT_LOG_LEVEL = 'info';
export const MAX_PERSISTED_LOG_ENTRIES = 1000;

const optionalTrimmedString = z.preprocess(
    (value) => {
        if (value === null || value === undefined) return undefined;
        if (typeof value !== 'string') return value;
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : undefined;
    },
    z.string().trim().optional(),
);

export const INPUT_SCHEMAS = {
    auth: {
        loginForm: z.object({
            email: z.string().trim().email(),
            password: z.string().min(6),
        }),
        registerForm: z.object({
            name: z.string().trim().min(1),
            email: z.string().trim().email(),
            password: z.string().min(6),
            phone: optionalTrimmedString,
            address: optionalTrimmedString,
        }),
    },
} as const;