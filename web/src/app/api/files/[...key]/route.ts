import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getObjectFromR2 } from '@/lib/r2';

export const runtime = 'nodejs';

export async function GET(
    _request: NextRequest,
    context: { params: Promise<{ key: string[] }> },
): Promise<NextResponse> {
    const { key: keyParts } = await context.params;
    const key = Array.isArray(keyParts) ? keyParts.join('/') : String(keyParts);

    const obj = await getObjectFromR2(key);
    if (!obj) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const headers = new Headers();
    headers.set('Content-Type', obj.contentType || 'application/octet-stream');
    // Keys are UUID-based in our uploads, safe to cache.
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (obj.etag) headers.set('ETag', obj.etag);

    return new NextResponse(obj.body, { status: 200, headers });
}
