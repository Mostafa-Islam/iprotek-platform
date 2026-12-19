/**
 * File: app/(company)/order-service/page.tsx
 * URL: /order-service
 * Purpose: "Order a Service" for residents (my-services.create, Step 43): the ACTIVE services offered in their building, as cards that open
 *          the times. Logins that aren't a current resident get a short note.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { ChevronRight, Clock, ConciergeBell } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getMyCatalogue } from "@/features/services/data";
import { myServiceImageUrl } from "@/features/services/paths";
import { CATEGORY_ICON, durationText, hoursText, priceText } from "@/features/services/tones";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function OrderServicePage() {
    return (
        <>
            <PageHeader title="Order a service" description="Cleaning, car wash and more — for your unit" />
            <Suspense fallback={<p className="text-ink-3"><Tx>Loading services…</Tx></p>}>
                <Catalogue />
            </Suspense>
        </>
    );
}

async function Catalogue() {
    const user = await getCurrentUser();
    if (!hasModule(user, "services")) return <EmptyState icon={ConciergeBell} title="Not available" description="Services aren't part of your building's portal yet." />;
    if (!userCan(user, "my-services.create")) forbidden();
    const { resident, services } = await getMyCatalogue();
    if (!resident) return <EmptyState icon={ConciergeBell} title="For residents" description="Residents order services here. The office orders for them on the Service Requests page." />;
    if (services.length === 0) return <EmptyState icon={ConciergeBell} title="No services yet" description="Your building has no services to order right now." />;

    return (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.map((s) => {
                const Icon = CATEGORY_ICON[s.category];
                return (
                    <li key={s.id}>
                        <Link href={`/order-service/${s.id}`} className="group block overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-pop">
                            {s.hasImage ? (
                                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                                <img src={myServiceImageUrl(s.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                            ) : (
                                <div className="grid aspect-video place-items-center bg-primary-50 text-primary-600">
                                    <Icon className="size-12" aria-hidden />
                                </div>
                            )}
                            <div className="space-y-2 p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-h3 font-semibold text-ink">{s.name}</p>
                                    <ChevronRight className="size-5 text-ink-3 group-hover:text-primary-600 rtl:rotate-180" />
                                </div>
                                {s.nameAr && <p dir="rtl" className="text-small text-ink-2">{s.nameAr}</p>}
                                {s.description && <p dir="auto" className="text-small text-ink-2">{s.description}</p>}
                                <p className="flex items-start gap-2 text-caption text-ink-3">
                                    <Clock className="mt-0.5 size-3.5 shrink-0" /> <Tx>{hoursText(s.openingHours)}</Tx>
                                </p>
                                <div className="flex flex-wrap gap-2 pt-1">
                                    <Badge tone={s.price === null ? "success" : "primary"}>{priceText(s.price)}</Badge>
                                    <Badge>{durationText(s.durationMinutes)}</Badge>
                                    {s.requiresApproval && <Badge tone="warning">Office approval</Badge>}
                                    {!s.canOrder && <Badge tone="danger">Not for your resident type</Badge>}
                                </div>
                            </div>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
