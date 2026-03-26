import { API_BASE_URL, STORAGE_KEYS } from './constants';
import { createAppLogger } from './logger';

const logger = createAppLogger('seller.api');

type ErrorResponse = {
    error?: string;
};

function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return 'Request failed';
}

export const api = {
    async request<T>(path: string, options: RequestInit = {}): Promise<T> {
        const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
        const token = await AsyncStorage.getItem(STORAGE_KEYS.token);
        const method = options.method || 'GET';
        const startedAt = Date.now();

        logger.debug('API request started', {
            method,
            path,
            hasAuthToken: Boolean(token),
        });

        try {
            const res = await fetch(`${API_BASE_URL}${path}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    ...options.headers,
                },
            });

            const data = (await res.json()) as T | ErrorResponse;

            if (!res.ok) {
                logger.warn('API request failed', {
                    method,
                    path,
                    status: res.status,
                    durationMs: Date.now() - startedAt,
                });
                const responseError = (data as ErrorResponse).error;
                throw new Error(responseError || 'Request failed');
            }

            logger.info('API request completed', {
                method,
                path,
                status: res.status,
                durationMs: Date.now() - startedAt,
            });

            return data as T;
        } catch (error) {
            logger.error(
                'API request exception',
                {
                    method,
                    path,
                    durationMs: Date.now() - startedAt,
                },
                error,
            );
            throw new Error(getErrorMessage(error));
        }
    },

    get<T>(path: string): Promise<T> {
        return api.request<T>(path);
    },
    post<T>(path: string, body: unknown): Promise<T> {
        return api.request<T>(path, { method: 'POST', body: JSON.stringify(body) });
    },
    put<T>(path: string, body: unknown): Promise<T> {
        return api.request<T>(path, { method: 'PUT', body: JSON.stringify(body) });
    },
    delete<T>(path: string): Promise<T> {
        return api.request<T>(path, { method: 'DELETE' });
    },
};
