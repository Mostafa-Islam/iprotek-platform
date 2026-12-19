/**
 * File: app/(company)/book/page.tsx
 * URL: /book
 * Purpose: "Book a facility" for residents (bookings.create, Step 37): the ACTIVE facilities of the building they live in
 *          now, as cards (photo, kind, opening hours, capacity, approval, fee) linking to the facility's booking page.
 *          Logins that aren't a current resident get a short note (the API answers an empty list for them).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { CalendarPlus, ChevronRight, Clock, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getMyFacilities } from "@/features/facilities/data";
import { myFacilityPhotoUrl } from "@/features/facilities/paths";
import { hoursText } from "@/features/facilities/slots";
import { KIND_ICON, KIND_LABEL } from "@/features/facilities/tones";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function BookPage() {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading facilities…</Tx></p>}>
            <BookContent />
        </Suspense>
    );
}

async function BookContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) return <EmptyState icon={CalendarPlus} title="Not available" description="Facility booking isn't part of your building's services yet." />;
    if (!userCan(user, "bookings.create")) forbidden();
    const mine = await getMyFacilities();

    if (!mine.resident) {
        return (
            <>
                <PageHeader title="Book a facility" />
                <EmptyState icon={CalendarPlus} title="For residents" description="Residents book their building's facilities here. The office books for them on the Bookings page." />
            </>
        );
    }

    return (
        <>
            <PageHeader title="Book a facility" description={`${mine.buildingName} · for ${mine.unitNumber}`} />
            {mine.facilities.length === 0 ? (
                <EmptyState icon={CalendarPlus} title="No facilities to book" description="Your building has no facilities open for booking right now." />
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {mine.facilities.map((f) => {
                        const Icon = KIND_ICON[f.kind];
                        return (
                            <li key={f.id}>
                                <Link href={`/book/${f.id}`} className="group block overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-pop">
                                    {f.photoIds[0] ? (
                                        // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                                        <img src={myFacilityPhotoUrl(f.id, f.photoIds[0])} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                                    ) : (
                                        <div className="grid aspect-video place-items-center bg-primary-50 text-primary-600">
                                            <Icon className="size-12" />
                                        </div>
                                    )}
                                    <div className="space-y-2 p-5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="text-h3 font-semibold text-ink">{f.name}</p>
                                                <p className="text-caption text-ink-3">
                                                    <Tx>{KIND_LABEL[f.kind]}
                                                    {f.levelName && ` · ${f.levelName}`}</Tx>
                                                </p>
                                            </div>
                                            <ChevronRight className="size-5 text-ink-3 group-hover:text-primary-600 rtl:rotate-180" />
                                        </div>
                                        <p className="flex items-center gap-2 text-small text-ink-2">
                                            <Clock className="size-4 text-ink-3" /> <Tx>{hoursText(f.openingHours)}</Tx>
                                        </p>
                                        <p className="flex items-center gap-2 text-small text-ink-2">
                                            <Users className="size-4 text-ink-3" /> <Tx>{f.capacity <= 1 ? "Private booking" : `Shared — up to ${f.capacity} people`}</Tx>
                                        </p>
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            {f.requiresApproval && <Badge tone="warning">Office approval</Badge>}
                                            {f.fee !== undefined && <Badge tone="neutral">Fee {formatMoney(f.fee)}</Badge>}
                                            {!f.canBook && <Badge tone="danger">Not for your resident type</Badge>}
                                        </div>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );
}
