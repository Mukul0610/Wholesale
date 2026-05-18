import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAppLogger } from '@/lib/logger';
import { INPUT_SCHEMAS, ROLES, UI_STRINGS } from '@/lib/constants';

const logger = createAppLogger('api.customers.byId');
const UI = UI_STRINGS.dashboardSeller.customers;

type RouteContext = { params: Promise<{ id: string }> };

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

export async function PUT(request: NextRequest, context: RouteContext): Promise<NextResponse> {
    try {
        const user = await getAuthUser();
        if (user?.role !== ROLES.SELLER) {
            return NextResponse.json({ error: 'Only sellers can update customers' }, { status: 403 });
        }

        const params = await context.params;
        const parsedId = INPUT_SCHEMAS.customer.customerIdParam.safeParse(params.id);
        if (!parsedId.success) {
            return NextResponse.json({ error: 'Invalid customer id' }, { status: 400 });
        }

        const existing = await prisma.customer.findFirst({
            where: {
                id: parsedId.data,
                sellerId: user.userId,
            },
            select: { id: true },
        });
        if (!existing) {
            return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
        }

        const input = parseCustomerInput(await request.json());
        if (!input.ok) {
            return NextResponse.json({ error: input.message }, { status: 400 });
        }

        const duplicatePhone = await prisma.customer.findFirst({
            where: {
                sellerId: user.userId,
                phone: input.data.phone,
                id: { not: parsedId.data },
            },
            select: { id: true },
        });

        if (duplicatePhone) {
            return NextResponse.json({ error: UI.customerPhoneAlreadyExists }, { status: 409 });
        }

        const customer = await prisma.customer.update({
            where: { id: parsedId.data },
            data: {
                name: input.data.name,
                phone: input.data.phone,
                address: input.data.address,
                type: input.data.type,
                photoUrl: input.data.photoUrl,
            },
        });

        return NextResponse.json({ customer });
    } catch (error) {
        logger.error('Customers PUT error', undefined, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
