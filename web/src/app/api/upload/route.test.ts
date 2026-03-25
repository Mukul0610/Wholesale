import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAuthUser = vi.fn();
const uploadToR2 = vi.fn();
const randomUUID = vi.fn();

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/r2', () => ({ uploadToR2 }));
vi.mock('crypto', async () => {
  const actual = await vi.importActual<typeof import('crypto')>('crypto');
  return { ...actual, randomUUID };
});

describe('api/upload POST', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    randomUUID.mockReturnValue('uuid-1');
  });

  it('requires auth', async () => {
    getAuthUser.mockResolvedValue(null);
    const { POST } = await import('./route');
    const req = { formData: vi.fn() } as never;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('validates no file', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    const { POST } = await import('./route');
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(null) }) } as never;
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('validates file type and max size', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    const { POST } = await import('./route');

    let file = { type: 'text/plain', size: 100, name: 'a.txt', arrayBuffer: vi.fn() };
    let req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    let res = await POST(req);
    expect(res.status).toBe(400);

    file = { type: 'image/png', size: 6 * 1024 * 1024, name: 'a.png', arrayBuffer: vi.fn() };
    req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('uploads valid image and returns URL', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    uploadToR2.mockResolvedValue('https://cdn.example.com/products/uuid-1.png');
    const { POST } = await import('./route');

    const file = {
      type: 'image/png',
      size: 100,
      name: 'a.png',
      arrayBuffer: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3]).buffer),
    };
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    const res = await POST(req);

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ url: 'https://cdn.example.com/products/uuid-1.png' });
    expect(uploadToR2).toHaveBeenCalled();
  });

  it('uses mime-derived extension when file name has no extension', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    uploadToR2.mockResolvedValue('https://cdn.example.com/products/uuid-1.webp');
    const { POST } = await import('./route');

    const file = {
      type: 'image/webp',
      size: 100,
      name: 'noext',
      arrayBuffer: vi.fn().mockResolvedValue(new Uint8Array([1, 2]).buffer),
    };
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(uploadToR2).toHaveBeenCalledWith(expect.any(Buffer), 'products/uuid-1.webp', 'image/webp');
  });

  it('returns explicit r2 env error when thrown', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    uploadToR2.mockRejectedValue(new Error('Missing required env var: R2_BUCKET_NAME'));
    const { POST } = await import('./route');

    const file = {
      type: 'image/jpeg',
      size: 100,
      name: 'a.jpg',
      arrayBuffer: vi.fn().mockResolvedValue(new Uint8Array([1]).buffer),
    };
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    const res = await POST(req);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'Missing required env var: R2_BUCKET_NAME' });
  });

  it('returns generic upload error for non-R2 failures', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    uploadToR2.mockRejectedValue(new Error('network fail'));
    const { POST } = await import('./route');

    const file = {
      type: 'image/jpeg',
      size: 100,
      name: 'a.jpg',
      arrayBuffer: vi.fn().mockResolvedValue(new Uint8Array([1]).buffer),
    };
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    const res = await POST(req);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'Upload failed' });
  });

  it('returns generic error when non-Error value is thrown', async () => {
    getAuthUser.mockResolvedValue({ userId: 'u1' });
    uploadToR2.mockRejectedValue('bad');
    const { POST } = await import('./route');

    const file = {
      type: 'image/jpeg',
      size: 100,
      name: 'a.jpg',
      arrayBuffer: vi.fn().mockResolvedValue(new Uint8Array([1]).buffer),
    };
    const req = { formData: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue(file) }) } as never;
    const res = await POST(req);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'Upload failed' });
  });
});
