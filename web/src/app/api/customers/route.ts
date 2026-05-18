import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES, UI_STRINGS } from '@/lib/constants';

const logger = createAppLogger('api.customers');
const UI = UI_STRINGS.dashboardSeller.customers;

type ZodFieldErrorMap = Record<string, string[] | undefined>;
type FlattenableCustomerValidationError = { flatten: () => { fieldErrors: ZodFieldErrorMap } };

function getCustomerValidationError(error: FlattenableCustomerValidationError): string {
    const fieldErrors = error.flatten().fieldErrors;
    if (fieldErrors.phone?.length) return UI.customerPhoneInvalid;
    if (fieldErrors.name?.length) return UI.customerNameRequired;
    return UI.fallbackSaveError;
}

type ParsedCustomerInput =
    | {
        ok: true;
        data: {
            name: string;
            phone: string;
            address: string | null;
            type: 'CASH' | 'BORROWER';
            photoUrl: string | null;
        };
    }
    | { ok: false; message: string };

function parseCustomerInput(body: unknown): ParsedCustomerInput {
    const parsed = INPUT_SCHEMAS.customer.upsertBody.safeParse(body);
    if (!parsed.success) {
        return { ok: false, message: getCustomerValidationError(parsed.error) };
    }

    const data = parsed.data;
    return {
        ok: true,
        data: {
            name: data.name,
            phone: data.phone,
            address: data.address?.trim() ? data.address.trim() : null,
            type: data.type,
            photoUrl: data.photoUrl?.trim() ? data.photoUrl.trim() : null,
        },
    };
}

export async function GET(): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can view customers' }, { status: 403 });
        }

        const customers = await prisma.customer.findMany({
            where: { sellerId: user.userId },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ customers });
    } catch (error) {
        logger.error('Customers GET error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can create customers' }, { status: 403 });
        }

        const input = parseCustomerInput(await request.json());
        if (!input.ok) {
            return NextResponse.json({ error: input.message }, { status: 400 });
        }

        const existingCustomer = await prisma.customer.findFirst({
            where: {
                sellerId: user.userId,
                phone: input.data.phone,
            },
            select: { id: true },
        });

        if (existingCustomer) {
            return NextResponse.json({ error: UI.customerPhoneAlreadyExists }, { status: 409 });
        }

        const customer = await prisma.customer.create({
            data: {
                sellerId: user.userId,
                name: input.data.name,
                phone: input.data.phone,
                address: input.data.address,
                type: input.data.type,
                photoUrl: input.data.photoUrl,
            },
        });

        return NextResponse.json({ customer }, { status: 201 });
    } catch (error) {
        logger.error('Customers POST error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
