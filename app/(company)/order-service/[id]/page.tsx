/**
 * File: app/(company)/order-service/[id]/page.tsx
 * URL: /order-service/<service id>  (?from=YYYY-MM-DD = the first day of the week shown)
 * Purpose: The times of one service for a resident (my-services.create, Step 43): pick a free one and order. A service of another building
 *          → 404 page. A unit with overdue rent sees why it can't order (when the company switched that on).
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { z } from "zod";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import OrderPanel from "@/features/services/components/order-panel";
import { getMyCatalogue, getMyServices, getMySlots } from "@/features/services/data";
import { durationText, priceText } from "@/features/services/tones";
import { pickOne } from "@/lib/url-filters";
import { Tx } from "@/i18n/tx";

// Page shell: params and searchParams are read inside <Suspense> (Cache Components)
export default function OrderServiceTimesPage({ params, searchParams }: PageProps<"/order-service/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading times…</Tx></p>}>
            <Times params={params} searchParams={searchParams} />
        </Suspense>
    );
}

async function Times({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentUser()]);
    if (!userCan(user, "my-services.create")) forbidden();
    const { services } = await getMyCatalogue();
    const service = services.find((s) => s.id === id);
    if (!service) notFound();
    const [slots, mine] = await Promise.all([getMySlots(id, pickOne(query.from, z.iso.date())), getMyServices()]);
    if (!slots) notFound();

    return (
        <>
            <DetailHeader
                backHref="/order-service"
                title={service.name}
                subtitle={`${priceText(service.price)} · ${durationText(service.durationMinutes)}`}
                badges={service.requiresApproval && <Badge tone="warning">Office approval</Badge>}
                actions={<></>}
            />
            {service.description && <p dir="auto" className="mb-4 max-w-3xl text-ink-2">{service.description}</p>}
            {!service.canOrder && <p className="mb-4 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink"><Tx>Your resident type can&apos;t order this service.</Tx></p>}
            {mine.blockedReason && <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink"><Tx>New orders are blocked for your unit: {mine.blockedReason}</Tx></p>}
            <OrderPanel service={service} slots={slots} canOrder={service.canOrder && !mine.blockedReason} />
        </>
    );
}
