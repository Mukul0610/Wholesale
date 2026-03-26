import { z } from 'zod';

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
	},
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
} as const;

export const UI_STRINGS = {
	auth: {
		common: {
			storeIcon: '🏪',
			phoneLabel: 'Phone',
			phonePlaceholder: '+91 9876543210',
			otpLabel: 'OTP',
			otpPlaceholderWaiting: 'Send OTP first',
			otpPlaceholderReady: 'Enter 6-digit OTP',
			sendOtp: 'Send OTP',
			resendOtp: 'Resend OTP',
			sendingOtp: 'Sending...',
			devOtpTemplate: 'Dev OTP: {otp}',
			fallbackSendOtpError: 'Failed to send OTP',
		},
		login: {
			title: 'Welcome back',
			subtitle: 'Sign in with your phone number',
			submit: 'Sign In',
			submitting: 'Signing in...',
			registerPrompt: "Don't have an account?",
			registerAction: 'Create one',
			fallbackSubmitError: 'Login failed',
		},
		register: {
			title: 'Create Account',
			subtitle: 'Join the WholesaleHub marketplace',
			buyerRoleName: 'Buyer',
			buyerRoleDescription: 'Purchase wholesale products',
			sellerRoleName: 'Seller',
			sellerRoleDescription: 'List products for sale',
			fullNameLabel: 'Full Name',
			fullNamePlaceholder: 'John Doe',
			addressLabel: 'Address (optional)',
			addressPlaceholder: 'Your business address',
			submit: 'Create Account',
			submitting: 'Creating...',
			loginPrompt: 'Already have an account?',
			loginAction: 'Sign in',
			fallbackSubmitError: 'Registration failed',
		},
	},
	dashboardBuyer: {
		nav: {
			brandIcon: '🏪',
			brandName: 'WholesaleHub',
			browseTab: '🛍️ Browse',
			ordersTab: '📋 Orders',
			cartButton: '🛒 Cart',
			switchingRole: 'Switching...',
			switchToSeller: 'Switch to Seller',
			logout: 'Logout',
		},
		messages: {
			fallbackSwitchRoleError: 'Failed to switch role',
			cartAddedTemplate: '{name} added to cart',
			orderPlaced: 'Order placed successfully!',
			fallbackPlaceOrderError: 'Failed to place order',
		},
		products: {
			title: 'Browse Products',
			subtitle: 'Find wholesale products from trusted sellers',
			searchPlaceholder: 'Search products...',
			allCategory: 'All',
			emptyTitle: 'No products found',
			lockedPriceMessage: '🔒 Price visible only to approved customers',
			minTemplate: 'Min: {count} {unit}s',
			stockTemplate: 'Stock: {count}',
			outOfStock: 'Out of Stock',
			requestAccess: 'Request Access',
			addToCart: '🛒 Add to Cart',
			pricePerUnitTemplate: '₹{price}/{unit}',
		},
		orders: {
			title: 'My Orders',
			subtitle: 'Track your order history',
			emptyTitle: 'No orders yet',
			tableOrderId: 'Order ID',
			tableItems: 'Items',
			tableTotal: 'Total',
			tableStatus: 'Status',
			tableDate: 'Date',
			itemsCountTemplate: '{count} item(s)',
		},
		cart: {
			title: '🛒 Shopping Cart',
			closeButton: '✕',
			emptyTitle: 'Your cart is empty',
			lockedPrice: '🔒 Price locked',
			unpricedTotal: '—',
			totalLabel: 'Total',
			placeOrder: 'Place Order',
			removeLockedItemsHint: 'Remove locked items before checkout.',
			removeIcon: '🗑️',
			decrement: '−',
			increment: '+',
			priceTotalTemplate: '₹{total}',
		},
	},
	dashboardSeller: {
		nav: {
			brandTitle: 'New Rai',
			brandSubtitle: 'Wholesale Admin',
			dashboard: 'Dashboard',
			products: 'Products',
			orders: 'Orders',
			customers: 'Customers',
			reports: 'Reports',
			settings: 'Settings',
			switchToBuyer: 'Switch to Buyer',
			switching: 'Switching...',
			logout: 'Logout',
			backButtonAriaLabel: 'Back',
		},
		header: {
			dashboard: 'Dashboard',
			editProduct: 'Edit Product',
			addNewProduct: 'Add New Product',
			products: 'Products',
			orders: 'Orders',
			customers: 'Customers',
			reports: 'Reports',
			settings: 'Settings',
		},
		products: {
			addProduct: '+ Add Product',
			discard: 'Discard',
			saveAndPublish: 'Save & Publish',
			uploading: 'Uploading...',
			totalProducts: 'Total Products',
			totalOrders: 'Total Orders',
			revenue: 'Revenue',
			itemsInStock: 'Items in Stock',
			emptyList: 'No products yet. Click "Add Product" to get started.',
			edit: '✏️ Edit',
			deleteIcon: '🗑️',
			imagesTitle: '🖼️ Product Images',
			imagesSub: 'Max 5 images',
			upload: 'Upload',
			basicInfoTitle: 'ℹ️ Basic Information',
			productNameLabel: 'Product Name',
			productNamePlaceholder: 'e.g. Heritage Leather Chelsea Boot',
			skuLabel: 'SKU',
			skuPlaceholder: 'NRF-2024-001',
			categoryLabel: 'Category',
			selectCategory: 'Select category',
			descriptionLabel: 'Description',
			descriptionPlaceholder: 'Crafted with premium materials…',
			technicalSpecsTitle: '🛠️ Technical Specs',
			materialLabel: 'Material',
			materialPlaceholder: 'Full-grain Leather',
			soleTypeLabel: 'Sole Type',
			soleTypePlaceholder: 'Goodyear Welted Rubber',
			weightLabel: 'Weight (per pair)',
			weightPlaceholder: '1.2 kg',
			originLabel: 'Origin',
			originPlaceholder: 'Italy / Vietnam',
			reset: 'Reset',
			pricingTitle: '💰 Wholesale & Pricing',
			minOrderLabel: 'Minimum Order Quantity (MOQ)',
			basePriceLabel: 'Base Price',
			profitCashLabel: 'Profit (Cash)',
			profitCashPlaceholder: '12.50',
			profitBorrowLabel: 'Profit (Borrow)',
			profitBorrowPlaceholder: '8.20',
			unitLabel: 'Unit',
			unitPairs: 'Pairs',
			unitPiece: 'Piece',
			unitKg: 'Kg',
			unitBox: 'Box',
			unitPack: 'Pack',
			initialStockLabel: 'Initial Stock',
			basePricePlaceholder: '45.00',
			articlesTitle: '🧩 Articles / Variants',
			addArticle: '+ Add Article',
			emptyVariants: 'Add variants (articles) for colors/sizes.',
			photoFallback: 'PHOTO',
			variantNameLabel: 'Article Name',
			variantNamePlaceholder: 'Classic Tan',
			variantStockLabel: 'Initial Stock',
			variantSizesLabel: 'Available Sizes',
			removeSizeAriaLabelTemplate: 'Remove size {size}',
			sizePrompt: 'Enter size (e.g., EU 40)',
			addSize: '+ Add Size',
			remove: 'Remove',
			imagePreviewAlt: 'Preview',
			variantImageAlt: 'Variant',
			removeImageAriaLabel: 'Remove image',
			tableOrderId: 'Order ID',
			tableBuyer: 'Buyer',
			tableTotal: 'Total',
			tableStatus: 'Status',
			tableDate: 'Date',
			minTemplate: 'Min: {count} {unit}s',
			stockTemplate: 'Stock: {count}',
			successUpdated: 'Product updated!',
			successCreated: 'Product created!',
			fallbackSaveError: 'Failed to save product',
			deleteConfirm: 'Delete this product?',
			fallbackDeleteError: 'Failed to delete product',
			successDeleted: 'Product deleted',
			fallbackDeleteActionError: 'Failed to delete',
			uploadError: 'Upload failed',
		},
		customers: {
			addNewTitle: '➕ Add New Customer',
			subtitle: 'Save your buyer details for faster orders',
			reset: 'Reset',
			uploadCustomerPhotoAriaLabel: 'Upload customer photo',
			customerPhotoAlt: 'Customer',
			photoLabel: 'Photo',
			customerTypeLabel: 'Customer Type',
			cash: 'CASH',
			borrower: 'BORROWER',
			customerNameLabel: 'Customer Name',
			phoneLabel: 'Phone',
			addressLabel: 'Address',
			listTitle: '👥 Customers',
			totalTemplate: '{count} total',
			defaultValue: '—',
			onboardingTitle: '📌 Customer Onboarding',
			onboardingSubtitle: 'A quick checklist',
			onboardingTipsTitle: 'Tips',
			onboardingTipName: 'Add a clear name (shop name)',
			onboardingTipPhone: 'Phone helps confirm orders faster',
			onboardingTipType: 'Set type: CASH or BORROWER',
			onboardingTipAddress: 'Keep address short and searchable',
			saveCustomer: 'Save Customer',
			customerNameRequired: 'Customer name is required',
			successAdded: 'Customer added!',
			fallbackSaveError: 'Failed to save customer',
			photoUploadError: 'Photo upload failed',
			emptyList: 'No customers yet. Add your first customer above.',
			namePlaceholder: 'e.g. Ravi Traders',
			phonePlaceholder: 'e.g. +91 98xxxxxx',
			addressPlaceholder: 'City, Area',
			cancel: 'Cancel',
		},
		settings: {
			storeSettings: '⚙️ Store Settings',
			storeSettingsSubtitle: 'Control who can see pricing',
			storeVisibilityLabel: 'Store Visibility',
			privateMode: 'PRIVATE',
			publicDescription: 'Public: Anyone can browse your products and see base price.',
			privateDescription: 'Private: Only customers you onboard (by phone) can see prices and place orders.',
			pricingWorksTitle: 'ℹ️ How Pricing Works',
			pricingWorksSubtitle: 'Based on store mode + customer type',
			pricingPublicTip: 'Public store shows base price to everyone.',
			pricingPrivateTip: 'Private store shows price only to onboarded customer phones.',
			pricingCashTip: 'Onboarded CASH customers see base + Cash profit.',
			pricingBorrowerTip: 'Onboarded BORROWER customers see base + Borrower profit.',
			publicMode: 'PUBLIC',
			saveSettings: 'Save Settings',
			saving: 'Saving...',
			successSaved: 'Settings saved',
			fallbackSaveError: 'Failed to save settings',
		},
		reports: {
			notImplemented: 'This section is not implemented yet.',
		},
		messages: {
			fallbackSwitchRoleError: 'Failed to switch role',
		},
	},
} as const;

export function formatUiString(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (match, key) =>
		Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
	);
}