import crypto from 'crypto';
import { OTP_MAX_ATTEMPTS, OTP_SECRET_FALLBACK, OTP_TTL_MS } from './constants';
import { prisma } from '@/lib/prisma';

function getOtpSecret(): string {
    // Used only to hash OTPs server-side.
    return process.env.OTP_SECRET || process.env.JWT_SECRET || OTP_SECRET_FALLBACK;
}

export function normalizePhone(input: unknown): string {
    if (typeof input !== 'string') return '';
    // Keep + and digits; drop spaces/dashes.
    const trimmed = input.trim();
    const cleaned = trimmed.replace(/[^+0-9]/g, '');
    return cleaned;
}

export function generateOtpCode(): string {
    const n = crypto.randomInt(0, 1_000_000);
    return String(n).padStart(6, '0');
}

function hashOtp(phone: string, code: string): string {
    const secret = getOtpSecret();
    return crypto.createHash('sha256').update(`${secret}|${phone}|${code}`).digest('hex');
}

export async function createPhoneOtp(phone: string): Promise<{ otpId: string; code: string; expiresAt: Date }> {
    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    const rec = await prisma.phoneOtp.create({
        data: {
            phone,
            codeHash: hashOtp(phone, code),
            expiresAt,
        },
        select: { id: true },
    });

    return { otpId: rec.id, code, expiresAt };
}

type OtpConsumeResult = { ok: true } | { ok: false; error: string; status: number };

export async function consumePhoneOtp(phone: string, code: string): Promise<OtpConsumeResult> {
    const now = new Date();

    const rec = await prisma.phoneOtp.findFirst({
        where: {
            phone,
            usedAt: null,
            expiresAt: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
    });

    if (!rec) {
        return { ok: false, error: 'OTP not found or expired', status: 400 };
    }

    if (rec.attempts >= OTP_MAX_ATTEMPTS) {
        return { ok: false, error: 'Too many attempts. Request a new OTP.', status: 429 };
    }

    const expectedHash = hashOtp(phone, code);
    const isMatch = crypto.timingSafeEqual(Buffer.from(expectedHash), Buffer.from(rec.codeHash));

    if (!isMatch) {
        await prisma.phoneOtp.update({
            where: { id: rec.id },
            data: { attempts: { increment: 1 } },
        });
        return { ok: false, error: 'Invalid OTP', status: 401 };
    }

    await prisma.phoneOtp.update({
        where: { id: rec.id },
        data: { usedAt: now },
    });

    return { ok: true };
}

export function isDevOtpReturnAllowed(): boolean {
    if (process.env.NODE_ENV === 'production') return false;
    const v = (process.env.OTP_DEV_MODE || '').trim().toLowerCase();
    return v === '1' || v === 'true' || v === 'yes';
}
