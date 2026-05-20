import { z } from 'zod';
import { UI_STRINGS } from './uiStrings';

export const JWT_SECRET_FALLBACK = 'wholesale-marketplace-secret-key-2024';
export const OTP_SECRET_FALLBACK = 'otp-secret-dev';
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export const ROLES = {
	BUYER: 'BUYER',
	SELLER: 'SELLER',
} as const;

export const CUSTOMER_TYPES = {
	CASH: 'CASH',
	BORROWER: 'BORROWER',
} as const;

export const CUSTOMER_PHONE_REGEX = /^\d{10}$/;

export const ORDER_STATUSES = {
	PENDING: 'PENDING',
	CONFIRMED: 'CONFIRMED',
	SHIPPED: 'SHIPPED',
	DELIVERED: 'DELIVERED',
	CANCELLED: 'CANCELLED',
} as const;

export const PRICE_MODES = {
	BASE: 'BASE',
	CASH: CUSTOMER_TYPES.CASH,
	BORROWER: CUSTOMER_TYPES.BORROWER,
} as const;

export const API_ENDPOINTS = {
	auth: {
		me: '/api/auth/me',
		login: '/api/auth/login',
		logout: '/api/auth/logout',
		register: '/api/auth/register',
		switchRole: '/api/auth/switch-role',
		startOtp: '/api/auth/otp/start',
	},
	resources: {
		categories: '/api/categories',
		products: '/api/products',
		orders: '/api/orders',
		customers: '/api/customers',
		upload: '/api/upload',
		sellerSettings: '/api/seller/settings',
		sellerStore: '/api/seller/store',
		sellerStoreAccessLinks: '/api/seller/store/access-links',
	},
	stores: '/api/stores',
	files: '/api/files',
} as const;

export const ROUTES = {
	login: '/login',
	register: '/register',
	dashboard: '/dashboard',
	dashboardProducts: '/dashboard/products',
	dashboardProductsNew: '/dashboard/products/new',
	dashboardOrders: '/dashboard/orders',
	dashboardCustomers: '/dashboard/customers',
	dashboardReports: '/dashboard/reports',
	dashboardSettings: '/dashboard/settings',
} as const;

export const STORAGE_KEYS = {
	token: 'token',
} as const;

export const SELLER_SETTINGS_KEYS = {
	storePublic: 'storePublic',
} as const;

export const FILE_STORAGE = {
	productsPrefix: 'products',
} as const;

export const LOG_LEVELS = {
	debug: 'debug',
	info: 'info',
	warn: 'warn',
	error: 'error',
} as const;

export const DEFAULT_LOG_LEVEL = 'info';
export const DEFAULT_LOG_RETENTION_DAYS = 14;
export const DEFAULT_LOG_PURGE_INTERVAL_MS = 60 * 60 * 1000;

export const INPUT_SCHEMAS = {
	auth: {
		loginBody: z.object({
			phone: z.string().trim().min(1),
			otp: z.string().trim().min(1),
		}),
		registerBody: z.object({
			name: z.string().trim().min(1),
			role: z.enum([ROLES.BUYER, ROLES.SELLER]),
			phone: z.string().trim().min(1),
			otp: z.string().trim().min(1),
			address: z.string().trim().optional(),
		}),
		otpStartBody: z.object({
			phone: z.string().trim().min(1),
		}),
	},
	store: {
		sellerProfilePutBody: z.object({
			storeName: z.string().trim().min(1).max(60),
			displayName: z.string().trim().max(80).optional(),
			description: z.string().trim().max(300).optional(),
			logoUrl: z.preprocess((v) => {
				if (typeof v !== 'string') return v;
				const t = v.trim();
				return t.length === 0 ? undefined : t;
			}, z.union([z.string().url().max(2048), z.string().regex(/^\//).max(2048)]).optional()),
		}),
		storeSlugParam: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
		storeAccessTokenQuery: z.string().trim().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/),
	},
	customer: {
		upsertBody: z.object({
			name: z.string().trim().min(1),
			phone: z.preprocess(
				(value) => {
					if (typeof value !== 'string') return value;
					const digitsOnly = value.replace(/\D/g, '');
					if (digitsOnly.length <= 10) return digitsOnly;
					return digitsOnly.slice(-10);
				},
				z.string().regex(CUSTOMER_PHONE_REGEX),
			),
			address: z.string().trim().optional(),
			type: z.preprocess(
				(value) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
				z.enum([CUSTOMER_TYPES.CASH, CUSTOMER_TYPES.BORROWER]),
			).default(CUSTOMER_TYPES.CASH),
			photoUrl: z.preprocess(
				(value) => {
					if (typeof value !== 'string') return value;
					const trimmed = value.trim();
					return trimmed.length === 0 ? undefined : trimmed;
				},
				z.string().url().max(2048).optional(),
			),
		}),
		customerIdParam: z.string().trim().min(1),
	},
	product: {
		productIdParam: z.string().trim().min(1),
		productUpdateBody: z.object({}).catchall(z.unknown()),
	},
} as const;

export function formatUiString(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (match, key) =>
		Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
	);
}

export { UI_STRINGS };