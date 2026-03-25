import { Readable } from 'stream';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();
const s3ClientCtorMock = vi.fn(() => ({ send: sendMock }));

class PutObjectCommandMock {
  input: unknown;

  constructor(input: unknown) {
    this.input = input;
  }
}

class DeleteObjectCommandMock {
  input: unknown;

  constructor(input: unknown) {
    this.input = input;
  }
}

class GetObjectCommandMock {
  input: unknown;

  constructor(input: unknown) {
    this.input = input;
  }
}

vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: s3ClientCtorMock,
  PutObjectCommand: PutObjectCommandMock,
  DeleteObjectCommand: DeleteObjectCommandMock,
  GetObjectCommand: GetObjectCommandMock,
}));

function setBaseR2Env() {
  vi.stubEnv('R2_ACCOUNT_ID', 'acc-1');
  vi.stubEnv('R2_ACCESS_KEY_ID', 'key-1');
  vi.stubEnv('R2_SECRET_ACCESS_KEY', 'secret-1');
  vi.stubEnv('R2_BUCKET_NAME', 'bucket-1');
}

describe('r2', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('throws when required env is missing', async () => {
    const { uploadToR2 } = await import('./r2');

    await expect(uploadToR2(Buffer.from('x'), 'products/a.jpg', 'image/jpeg')).rejects.toThrow(
      'Missing required env var: R2_ACCOUNT_ID',
    );
    expect(s3ClientCtorMock).not.toHaveBeenCalled();
  });

  it('uploads and returns public URL when configured', async () => {
    setBaseR2Env();
    vi.stubEnv('R2_PUBLIC_URL', 'https://cdn.example.com/base/');
    sendMock.mockResolvedValue({});

    const { uploadToR2 } = await import('./r2');
    const url = await uploadToR2(Buffer.from('hello'), 'products/p1.jpg', 'image/jpeg');

    expect(url).toBe('https://cdn.example.com/base/products/p1.jpg');
    expect(s3ClientCtorMock).toHaveBeenCalledTimes(1);

    const command = sendMock.mock.calls[0][0] as { input: Record<string, unknown> };
    expect(command.input).toEqual({
      Bucket: 'bucket-1',
      Key: 'products/p1.jpg',
      Body: Buffer.from('hello'),
      ContentType: 'image/jpeg',
    });
  });

  it('falls back to API file URL when public URL is not set', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({});

    const { uploadToR2 } = await import('./r2');
    const url = await uploadToR2(Buffer.from('hello'), 'products/p2.jpg', 'image/jpeg');

    expect(url).toBe('/api/files/products/p2.jpg');
  });

  it('reuses singleton client across operations', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({});

    const { uploadToR2, deleteFromR2 } = await import('./r2');
    await uploadToR2(Buffer.from('hello'), 'products/p3.jpg', 'image/jpeg');
    await deleteFromR2('/api/files/products/p3.jpg');

    expect(s3ClientCtorMock).toHaveBeenCalledTimes(1);
  });

  it('deletes with key extracted from absolute URL and passthrough key', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({});

    const { deleteFromR2 } = await import('./r2');

    await deleteFromR2('https://example.com/api/files/products/p4.jpg');
    await deleteFromR2('products/p5.jpg');

    const first = sendMock.mock.calls[0][0] as { input: Record<string, unknown> };
    const second = sendMock.mock.calls[1][0] as { input: Record<string, unknown> };

    expect(first.input).toEqual({ Bucket: 'bucket-1', Key: 'products/p4.jpg' });
    expect(second.input).toEqual({ Bucket: 'bucket-1', Key: 'products/p5.jpg' });
  });

  it('deletes with key extracted from non-api absolute URL path', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({});

    const { deleteFromR2 } = await import('./r2');
    await deleteFromR2('https://example.com/uploads/products/p6.jpg');

    const command = sendMock.mock.calls[0][0] as { input: Record<string, unknown> };
    expect(command.input).toEqual({ Bucket: 'bucket-1', Key: 'uploads/products/p6.jpg' });
  });

  it('returns null when object body is missing', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({ Body: undefined });

    const { getObjectFromR2 } = await import('./r2');
    await expect(getObjectFromR2('products/none.jpg')).resolves.toBeNull();
  });

  it('maps Node readable body into web stream', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({
      Body: Readable.from([Buffer.from('abc')]),
      ContentType: 'image/jpeg',
      ETag: 'etag-1',
    });

    const { getObjectFromR2 } = await import('./r2');
    const out = await getObjectFromR2('products/p6.jpg');

    expect(out?.contentType).toBe('image/jpeg');
    expect(out?.etag).toBe('etag-1');
    expect(out?.body).toBeTruthy();
  });

  it('maps readable body with null metadata defaults', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({
      Body: Readable.from([Buffer.from('abc')]),
    });

    const { getObjectFromR2 } = await import('./r2');
    const out = await getObjectFromR2('products/p6b.jpg');

    expect(out?.contentType).toBeNull();
    expect(out?.etag).toBeNull();
    expect(out?.body).toBeTruthy();
  });

  it('uses transformToWebStream when available', async () => {
    setBaseR2Env();
    const webStream = new ReadableStream<Uint8Array>();
    sendMock.mockResolvedValue({
      Body: {
        transformToWebStream: () => webStream,
      },
      ContentType: 'text/plain',
      ETag: null,
    });

    const { getObjectFromR2 } = await import('./r2');
    const out = await getObjectFromR2('products/p7.txt');

    expect(out?.body).toBe(webStream);
    expect(out?.contentType).toBe('text/plain');
    expect(out?.etag).toBeNull();
  });

  it('falls back to buffering when body is not a stream', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({
      Body: new Uint8Array([1, 2, 3]),
      ContentType: 'application/octet-stream',
      ETag: 'etag-2',
    });

    const { getObjectFromR2 } = await import('./r2');
    const out = await getObjectFromR2('products/p8.bin');

    expect(out?.contentType).toBe('application/octet-stream');
    expect(out?.etag).toBe('etag-2');
    expect(out?.body).toBeTruthy();
  });

  it('falls back to buffering with null metadata defaults', async () => {
    setBaseR2Env();
    sendMock.mockResolvedValue({
      Body: new Uint8Array([4, 5, 6]),
    });

    const { getObjectFromR2 } = await import('./r2');
    const out = await getObjectFromR2('products/p8b.bin');

    expect(out?.contentType).toBeNull();
    expect(out?.etag).toBeNull();
    expect(out?.body).toBeTruthy();
  });

  it('returns null when client throws while fetching object', async () => {
    setBaseR2Env();
    sendMock.mockRejectedValue(new Error('boom'));

    const { getObjectFromR2 } = await import('./r2');
    await expect(getObjectFromR2('products/p9.jpg')).resolves.toBeNull();
  });
});
