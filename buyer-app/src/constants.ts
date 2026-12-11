import { z } from 'zod';

export const API_BASE_URL = 'http://10.0.2.2:3000';

export const API_ENDPOINTS = {
    auth: {
        otpStart: '/api/auth/otp/start',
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
        requestFailedMessage: 'Request failed',
    },
    auth: {
        otp: {
            devOtpTitle: 'Dev OTP',
            devOtpTemplate: 'OTP: {otp}',
            sentTitle: 'OTP Sent',
            sentMessage: 'Check your phone for the OTP',
        },
        login: {
            icon: '🛒',
            subtitle: 'Buyer App - Sign in to browse wholesale products',
            phonePlaceholder: 'Phone',
            otpPlaceholder: 'OTP',
            otpDisabledPlaceholder: 'Send OTP first',
            sendOtp: 'Send OTP',
            resendOtp: 'Resend OTP',
            sendingOtp: 'Sending...',
            submit: 'Sign In',
            submitting: 'Signing in...',
            registerPrompt: "Don't have an account?",
            registerAction: 'Register',
            emptyFieldsError: 'Please enter phone and OTP',
            phoneRequiredError: 'Enter phone number',
            otpRequiredError: 'Enter OTP',
            wrongRoleError: 'This app is for buyers only. Please use the seller app.',
        },
        register: {
            title: 'Create Account',
            subtitle: 'Join as a Buyer on WholesaleHub',
            namePlaceholder: 'Full Name*',
            phonePlaceholder: 'Phone*',
            otpPlaceholder: 'OTP*',
            otpDisabledPlaceholder: 'Send OTP first',
            sendOtp: 'Send OTP',
            resendOtp: 'Resend OTP',
            sendingOtp: 'Sending...',
            addressPlaceholder: 'Address (optional)',
            submit: 'Create Account',
            submitting: 'Creating...',
            loginPrompt: 'Already have an account?',
            loginAction: 'Sign In',
            requiredFieldsError: 'Please fill required fields',
        },
    },
    main: {
        common: {
            currencyTemplate: '₹{amount}',
            currencyPerUnitTemplate: '₹{amount}/{unit}',
        },
        icons: {
            cart: '🛒',
            products: '📦',
            orders: '📋',
        },
        browse: {
            title: '🛍️ Browse Products',
            searchPlaceholder: '🔍 Search products...',
            allCategory: 'All',
            minPricePlaceholder: 'Min ₹',
            maxPricePlaceholder: 'Max ₹',
            sortDefault: 'Sort: Default',
            sortPriceAsc: 'Price: Low → High',
            sortPriceDesc: 'Price: High → Low',
            noProducts: 'No products found',
            requestAccess: 'Request Access',
            priceLocked: '🔒 Price locked (approved customers only)',
            addToCart: '🛒 Add to Cart',
            minTemplate: 'Min: {count} / carton',
            variationsCountTemplate: '{count} variation(s)',
            cartAddedTitle: 'Added',
            cartAddedTemplate: '{name} ({quantity} {unit}) added to cart',
        },
        productDetail: {
            back: '← Back',
            variationsTitle: 'Variations',
            selectedBadge: 'Selected',
            descriptionTitle: 'Description',
            minOrderTemplate: 'Min Order: {count} {unit} / carton',
            sizesTemplate: 'Sizes: {sizes}',
            sellerTemplate: 'Seller: {name}',
            addToCart: '🛒 Add to Cart',
        },
        addToCartModal: {
            title: 'Add to Cart',
            minOrderInfoTemplate: 'Min Order: {minOrder} {unit} per carton',
            cartonLabel: 'Number of Cartons',
            cartonPlaceholder: 'Enter cartons (1, 2, 3...)',
            naturalNumberError: 'Please enter a valid natural number (1, 2, 3...)',
            totalQuantityTemplate: 'Total Quantity: {cartons} × {minOrder} = {total} {unit}',
            estimatedTotalTemplate: 'Estimated Total: ₹{amount}',
            remarksLabel: 'Remarks (optional)',
            remarksPlaceholder: 'Add packing, color, or delivery remarks...',
            cancel: 'Cancel',
            confirm: 'Confirm Add to Cart',
        },
        cart: {
            title: '🛒 Cart',
            emptyTitle: 'Your cart is empty',
            browseProducts: 'Browse Products',
            totalLabel: 'Total',
            lockedTotalPlaceholder: '—',
            placeOrder: 'Place Order',
            successTitle: 'Success',
            orderPlaced: 'Order placed successfully!',
            lockedPriceLabel: '🔒 Price locked',
            lockedItemsCheckoutMessage: 'Remove locked items before checkout.',
            cartonBreakdownTemplate: '{cartons} carton(s) × {minOrder} = {total} {unit}',
            remarksTemplate: 'Remarks: {remarks}',
            variationTemplate: 'Variation: {name}',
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
            phone: z.string().trim().min(1),
            otp: z.string().trim().min(1),
        }),
        registerForm: z.object({
            name: z.string().trim().min(1),
            phone: z.string().trim().min(1),
            otp: z.string().trim().min(1),
            address: optionalTrimmedString,
        }),
    },
} as const;