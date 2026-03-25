import jwt from 'jsonwebtoken';
import { cookies, headers } from 'next/headers';
import { JWT_SECRET_FALLBACK } from './constants';

const JWT_SECRET = process.env.JWT_SECRET || JWT_SECRET_FALLBACK;

export interface JWTPayload {
    userId: string;
    email?: string | null;
    phone?: string | null;
    role: string;
    name: string;
}

export function signToken(payload: JWTPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JWTPayload | null {
    try {
        return jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch {
        return null;
    }
}

export async function getAuthUser(): Promise<JWTPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (token) return verifyToken(token);

    const headerStore = await headers();
    const auth = headerStore.get('authorization') || headerStore.get('Authorization');
    if (auth && auth.toLowerCase().startsWith('bearer ')) {
        const bearer = auth.slice(7).trim();
        if (bearer) return verifyToken(bearer);
    }

    return null;
}
