import { NextResponse } from 'next/server';

export async function POST(): Promise<NextResponse> {
    const response = NextResponse.json({ message: 'Logged out' });
    response.cookies.set('token', '', { httpOnly: true, maxAge: 0, path: '/' });
    return response;
}
