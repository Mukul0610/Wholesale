import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { uploadToR2 } from '@/lib/r2';
import { randomUUID } from 'crypto';
import path from 'path';
import { createAppLogger } from '@/lib/logger';

const logger = createAppLogger('api.upload');

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        if (!ALLOWED_TYPES.includes(file.type)) {
            return NextResponse.json(
                { error: `Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}` },
                { status: 400 },
            );
        }

        if (file.size > MAX_SIZE_BYTES) {
            return NextResponse.json({ error: 'File too large. Max size is 5 MB' }, { status: 400 });
        }

        const ext = path.extname(file.name) || `.${file.type.split('/')[1]}`;
        const key = `products/${randomUUID()}${ext}`;

        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadToR2(buffer, key, file.type);

        return NextResponse.json({ url });
    } catch (error) {
        logger.error('Upload error', undefined, error);

        const message = error instanceof Error ? error.message : 'Upload failed';
        if (message.startsWith('Missing required env var: R2_')) {
            return NextResponse.json({ error: message }, { status: 500 });
        }

        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}
