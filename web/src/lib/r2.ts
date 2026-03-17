import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const R2 = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
});

const BUCKET = process.env.R2_BUCKET_NAME!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;

/**
 * Upload a file buffer to R2 and return its public URL.
 * @param buffer   Raw file bytes
 * @param key      Object key (e.g. "products/uuid.jpg")
 * @param mimeType e.g. "image/jpeg"
 */
export async function uploadToR2(buffer: Buffer, key: string, mimeType: string): Promise<string> {
    await R2.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
    }));
    return `${PUBLIC_URL}/${key}`;
}

/**
 * Delete an object from R2 by its public URL or key.
 * Accepts either the full R2 public URL or just the object key.
 */
export async function deleteFromR2(urlOrKey: string): Promise<void> {
    // Extract key from full URL if needed
    const key = urlOrKey.startsWith('http')
        ? urlOrKey.replace(`${PUBLIC_URL}/`, '')
        : urlOrKey;

    await R2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
