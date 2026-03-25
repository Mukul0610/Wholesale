import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { API_ENDPOINTS } from './constants';

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required env var: ${name}`);
    }
    return value;
}

let r2Client: S3Client | null = null;
function getR2Client(): S3Client {
    if (r2Client) return r2Client;

    const accountId = requireEnv('R2_ACCOUNT_ID');
    const accessKeyId = requireEnv('R2_ACCESS_KEY_ID');
    const secretAccessKey = requireEnv('R2_SECRET_ACCESS_KEY');

    r2Client = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        forcePathStyle: true,
        credentials: {
            accessKeyId,
            secretAccessKey,
        },
    });
    return r2Client;
}

function getBucket(): string {
    return requireEnv('R2_BUCKET_NAME');
}

function getPublicUrl(): string | null {
    return process.env.R2_PUBLIC_URL || null;
}

function publicUrlForKey(key: string): string {
    const base = getPublicUrl();
    if (base) {
        return `${base.replace(/\/+$/, '')}/${key}`;
    }
    return `${API_ENDPOINTS.files}/${key}`;
}

function keyFromUrlOrKey(urlOrKey: string): string {
    const apiFilesPrefix = `${API_ENDPOINTS.files}/`;
    if (urlOrKey.startsWith(apiFilesPrefix)) {
        return urlOrKey.slice(apiFilesPrefix.length);
    }

    if (urlOrKey.startsWith('http://') || urlOrKey.startsWith('https://')) {
        const url = new URL(urlOrKey);
        const path = url.pathname.replace(/^\/+/, '');
        const normalizedApiFilesPath = `${API_ENDPOINTS.files.replace(/^\/+/, '')}/`;
        return path.startsWith(normalizedApiFilesPath) ? path.slice(normalizedApiFilesPath.length) : path;
    }

    return urlOrKey;
}

/**
 * Upload a file buffer to R2 and return its public URL.
 * @param buffer   Raw file bytes
 * @param key      Object key (e.g. "products/uuid.jpg")
 * @param mimeType e.g. "image/jpeg"
 */
export async function uploadToR2(buffer: Buffer, key: string, mimeType: string): Promise<string> {
    const R2 = getR2Client();
    const BUCKET = getBucket();

    await R2.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
    }));
    return publicUrlForKey(key);
}

/**
 * Delete an object from R2 by its public URL or key.
 * Accepts either the full R2 public URL or just the object key.
 */
export async function deleteFromR2(urlOrKey: string): Promise<void> {
    const R2 = getR2Client();
    const BUCKET = getBucket();

    const key = keyFromUrlOrKey(urlOrKey);

    await R2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export async function getObjectFromR2(key: string): Promise<{ body: ReadableStream<Uint8Array>; contentType: string | null; etag: string | null } | null> {
    const R2 = getR2Client();
    const BUCKET = getBucket();

    try {
        const out = await R2.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
        const body = out.Body;
        if (!body) return null;

        // In Node.js, Body is usually a stream.Readable.
        if (body instanceof Readable) {
            return {
                body: Readable.toWeb(body) as ReadableStream<Uint8Array>,
                contentType: out.ContentType ?? null,
                etag: out.ETag ?? null,
            };
        }

        // Some runtimes expose a WebStream helper.
        const maybeAny = body as unknown as { transformToWebStream?: () => ReadableStream<Uint8Array> };
        if (typeof maybeAny.transformToWebStream === 'function') {
            return {
                body: maybeAny.transformToWebStream(),
                contentType: out.ContentType ?? null,
                etag: out.ETag ?? null,
            };
        }

        // Fallback: buffer into memory.
        const bytes = await new Response(body as BodyInit).arrayBuffer();
        return {
            body: new Response(bytes).body as ReadableStream<Uint8Array>,
            contentType: out.ContentType ?? null,
            etag: out.ETag ?? null,
        };
    } catch {
        return null;
    }
}
