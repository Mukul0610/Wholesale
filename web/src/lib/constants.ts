export const JWT_SECRET_FALLBACK = 'wholesale-marketplace-secret-key-2024';
export const OTP_SECRET_FALLBACK = 'otp-secret-dev';
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export const LOG_LEVELS = {
	debug: 'debug',
	info: 'info',
	warn: 'warn',
	error: 'error',
} as const;

export const DEFAULT_LOG_LEVEL = 'info';
export const DEFAULT_LOG_RETENTION_DAYS = 14;
export const DEFAULT_LOG_PURGE_INTERVAL_MS = 60 * 60 * 1000;