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

export const SELLER_ROLE = ROLES.SELLER;

export const UI_STRINGS = {
    common: {
        appName: 'WholesaleHub',
        alertErrorTitle: 'Error',
    },
    auth: {
        login: {
            icon: '📦',
            subtitle: 'Seller App - Manage your wholesale business',
            emailPlaceholder: 'Email',
            passwordPlaceholder: 'Password',
            submit: 'Sign In',
            submitting: 'Signing in...',
            registerPrompt: "Don't have an account?",
            registerAction: 'Register',
            emptyFieldsError: 'Please fill all fields',
            invalidEmailError: 'Please enter a valid email address',
            invalidPasswordError: 'Password must be at least 6 characters',
            wrongRoleError: 'This app is for sellers only. Please use the buyer app.',
        },
        register: {
            title: 'Create Account',
            subtitle: 'Join as a Seller on WholesaleHub',
            namePlaceholder: 'Business Name*',
            emailPlaceholder: 'Email*',
            passwordPlaceholder: 'Password*',
            phonePlaceholder: 'Phone (optional)',
            addressPlaceholder: 'Business Address (optional)',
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
        products: {
            title: '📦 My Products',
            addButton: '+ Add',
            statsProducts: 'Products',
            statsOrders: 'Orders',
            statsRevenue: 'Revenue',
            statsStock: 'Stock',
            noProducts: 'No products yet. Tap "+ Add" to get started!',
            stockAndMinTemplate: 'Stock: {stock} | Min: {minOrder}',
            editButton: '✏️ Edit',
            deleteButton: '🗑️ Delete',
            successTitle: 'Success',
            productUpdated: 'Product updated',
            productCreated: 'Product created',
            deleteTitle: 'Delete',
            deleteConfirm: 'Are you sure?',
            deleteAction: 'Delete',
            cancelAction: 'Cancel',
            modalTitleEdit: '✏️ Edit Product',
            modalTitleNew: '📦 New Product',
            productNamePlaceholder: 'Product Name',
            descriptionPlaceholder: 'Description',
            pricePlaceholder: 'Price (₹)',
            minOrderPlaceholder: 'Min Order',
            stockPlaceholder: 'Stock',
            unitPlaceholder: 'Unit (piece, kg...)',
            categoryLabel: 'Category:',
            saveButton: 'Save',
            createButton: 'Create',
            cancelButton: 'Cancel',
            formCategoryTemplate: '{icon} {name}',
            fallbackCategoryIcon: '📦',
        },
        orders: {
            title: '📋 Incoming Orders',
            emptyTitle: 'No orders yet',
            updateTitle: 'Update',
            updatePromptTemplate: 'Mark order as {status}?',
            yesAction: 'Yes',
            cancelAction: 'Cancel',
            itemLineTemplate: '{name} × {quantity} = ₹{total}',
            confirmAction: '✓ Confirm',
            shipAction: '🚚 Ship',
            deliveredAction: '✓ Delivered',
            cancelOrderAction: '✕ Cancel',
        },
        profile: {
            fallbackName: 'Seller',
            roleBadge: ROLES.SELLER,
            logout: 'Logout',
            avatarIcon: '📦',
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