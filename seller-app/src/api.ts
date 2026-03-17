const API_BASE_URL = 'http://10.0.2.2:3000'; // Android emulator => localhost

export const api = {
    async request(path: string, options: RequestInit = {}) {
        const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
        const token = await AsyncStorage.getItem('token');

        const res = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...options.headers,
            },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    },

    get: (path: string) => api.request(path),
    post: (path: string, body: unknown) => api.request(path, { method: 'POST', body: JSON.stringify(body) }),
    put: (path: string, body: unknown) => api.request(path, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (path: string) => api.request(path, { method: 'DELETE' }),
};
