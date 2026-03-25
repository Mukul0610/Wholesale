import { API_BASE_URL, STORAGE_KEYS } from './constants';
import { createAppLogger } from './logger';

const logger = createAppLogger('seller.api');

export const api = {
    async request(path: string, options: RequestInit = {}) {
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

            const data = await res.json();

            if (!res.ok) {
                logger.warn('API request failed', {
                    method,
                    path,
                    status: res.status,
                    durationMs: Date.now() - startedAt,
                });
                throw new Error(data.error || 'Request failed');
            }

            logger.info('API request completed', {
                method,
                path,
                status: res.status,
                durationMs: Date.now() - startedAt,
            });

            return data;
        } catch (error) {
            logger.error(
                'API request exception',
                {
                    method,
                    path,
                    durationMs: Date.now() - startedAt,
                },
                error
            );
            throw error;
        }
    },

    get: (path: string) => api.request(path),
    post: (path: string, body: unknown) => api.request(path, { method: 'POST', body: JSON.stringify(body) }),
    put: (path: string, body: unknown) => api.request(path, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (path: string) => api.request(path, { method: 'DELETE' }),
};
