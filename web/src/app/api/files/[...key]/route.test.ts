import { describe, it, expect, vi, beforeEach } from 'vitest';

const getObjectFromR2 = vi.fn();
vi.mock('@/lib/r2', () => ({ getObjectFromR2 }));

describe('api/files/[...key] GET', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 404 when object is missing', async () => {
    getObjectFromR2.mockResolvedValue(null);
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ key: ['a.jpg'] }) });
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: 'Not found' });
  });

  it('returns object with fallback content type and cache headers', async () => {
    const stream = new ReadableStream<Uint8Array>();
    getObjectFromR2.mockResolvedValue({ body: stream, contentType: null, etag: null });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ key: ['products', 'a.jpg'] }) });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/octet-stream');
    expect(res.headers.get('cache-control')).toContain('immutable');
  });

  it('sets ETag header when provided', async () => {
    const stream = new ReadableStream<Uint8Array>();
    getObjectFromR2.mockResolvedValue({ body: stream, contentType: 'image/jpeg', etag: 'abc' });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ key: ['products', 'b.jpg'] }) });
    expect(res.headers.get('etag')).toBe('abc');
  });

  it('handles non-array key params', async () => {
    const stream = new ReadableStream<Uint8Array>();
    getObjectFromR2.mockResolvedValue({ body: stream, contentType: 'text/plain', etag: null });
    const { GET } = await import('./route');

    const res = await GET({} as never, { params: Promise.resolve({ key: 'single.txt' as unknown as string[] }) });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain');
  });
});
