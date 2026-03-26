import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

const getItem = vi.fn();

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem,
  },
}));

describe('api', () => {
  beforeEach(() => {
    getItem.mockReset();
    vi.restoreAllMocks();
  });

  it('adds auth header when token exists', async () => {
    getItem.mockResolvedValue('token-1');
    const fetchMock = vi.spyOn(globalThis, 'fetch' as never).mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);

    const data = await api.get('/api/orders');

    expect(data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('http://10.0.2.2:3000/api/orders', expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: 'Bearer token-1',
      }),
    }));
  });

  it('throws with API error message on failure', async () => {
    getItem.mockResolvedValue(null);
    vi.spyOn(globalThis, 'fetch' as never).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Bad request' }),
    } as Response);

    await expect(api.post('/api/orders', { a: 1 })).rejects.toThrow('Bad request');
  });

  it('supports put and delete helpers', async () => {
    getItem.mockResolvedValue(null);
    const fetchMock = vi.spyOn(globalThis, 'fetch' as never).mockResolvedValue({
      ok: true,
      json: async () => ({ done: true }),
    } as Response);

    await api.put('/api/orders/1', { x: 1 });
    await api.delete('/api/orders/1');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to default error text for non-Error exceptions', async () => {
    getItem.mockResolvedValue(null);
    vi.spyOn(globalThis, 'fetch' as never).mockRejectedValue('network-down');

    await expect(api.get('/api/orders')).rejects.toThrow('Request failed');
  });
});
