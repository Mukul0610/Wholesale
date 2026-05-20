import { redirect } from 'next/navigation';

export default async function LegacyProductCatchAll({
    params,
}: {
    params: Promise<{ rest?: string[] }> | { rest?: string[] };
}): Promise<null> {
    const resolved = await params;
    const rest = resolved?.rest || [];
    if (!rest.length) return null;

    // If last segment looks like an id, redirect to canonical /product/:id
    const id = rest[rest.length - 1];
    if (!id) return null;
    redirect(`/product/${encodeURIComponent(id)}`);
}
