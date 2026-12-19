/**
 * File: app/(company)/book/[id]/page.tsx
 * URL: /book/<facility id>  (?from=YYYY-MM-DD&days=1|7 = the grid)
 * Purpose: A resident books one facility of their building (bookings.create, Step 37): photos, rules and the availability
 *          grid (free / full / closed — never who booked); a free cell opens the booking dialog. Another building's
 *          facility → 404 page; a blocked unit sees the reason and can't pick a time.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { z } from "zod";
import { CalendarPlus, ScrollText } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import PhotoStrip from "@/features/facilities/components/photo-strip";
import ResidentBookingPanel from "@/features/facilities/components/resident-booking-panel";
import { getMyAvailability, getMyBookings, getMyFacilities } from "@/features/facilities/data";
import { hoursText } from "@/features/facilities/slots";
import { capacityText, durationText, KIND_LABEL } from "@/features/facilities/tones";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";
import { Tx } from "@/i18n/tx";

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function BookFacilityPage({ params, searchParams }: PageProps<"/book/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading…</Tx></p>}>
            <BookFacility params={params} searchParams={searchParams} />
        </Suspense>
    );
}

async function BookFacility({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { id } = await params;
    const query = await searchParams;
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) return <EmptyState icon={CalendarPlus} title="Not available" description="Facility booking isn't part of your building's services yet." />;
    if (!userCan(user, "bookings.create")) forbidden();

    const from = pickOne(query.from, z.iso.date());
    const days = pickOne(query.days, z.enum(["1", "7"])) === "7" ? 7 : 1;
    // My building's facilities (the one asked for must be among them) + the grid + whether my unit is blocked
    const [mine, availability, myBookings] = await Promise.all([getMyFacilities(), getMyAvailability(id, from, days), getMyBookings()]);
    const facility = mine.facilities.find((f) => f.id === id);
    if (!facility || !availability) notFound();

    return (
        <>
            <DetailHeader
                backHref="/book"
                title={facility.name}
                subtitle={`${KIND_LABEL[facility.kind]} · ${mine.buildingName}${facility.levelName ? ` · ${facility.levelName}` : ""}`}
                badges={
                    <>
                        <Badge tone="primary">{capacityText(facility.capacity)}</Badge>
                        {facility.requiresApproval && <Badge tone="warning">Office approval</Badge>}
                    </>
                }
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <ResidentBookingPanel facility={facility} availability={availability} from={from ?? availability.today} days={days} blockedReason={myBookings.blockedReason} />

                {/* ---------- About the facility ---------- */}
                <div className="space-y-6">
                    {facility.photoIds.length > 0 && <PhotoStrip facilityId={facility.id} photoIds={facility.photoIds} name={facility.name} />}
                    <SectionCard icon={ScrollText} title="Rules">
                        <InfoGrid>
                            <InfoItem label="Opening hours" value={hoursText(facility.openingHours)} />
                            <InfoItem label="Times" value={facility.mode === "SLOTS" && facility.slotMinutes ? `${durationText(facility.slotMinutes)} slots` : `From ${durationText(facility.minMinutes)}`} />
                            <InfoItem label="Longest booking" value={durationText(facility.maxMinutes)} />
                            <InfoItem label="Guests" value={facility.maxGuests ? `Up to ${facility.maxGuests}` : "No guests"} />
                            <InfoItem label="Book ahead" value={`${facility.minNoticeHours ? `At least ${facility.minNoticeHours} h, ` : ""}at most ${facility.maxAdvanceDays} day(s)`} />
                            <InfoItem label="Per unit" value={[facility.maxPerDay && `${facility.maxPerDay} a day`, facility.maxPerWeek && `${facility.maxPerWeek} a week`].filter(Boolean).join(" · ") || "No limit"} />
                            <InfoItem label="Cancel" value={`Up to ${facility.cancelCutoffHours} hour(s) before`} />
                            {(facility.fee !== undefined || facility.deposit !== undefined) && (
                                <InfoItem label="Fee / deposit" value={[facility.fee !== undefined && formatMoney(facility.fee), facility.deposit !== undefined && `Deposit ${formatMoney(facility.deposit)}`].filter(Boolean).join(" · ")} />
                            )}
                        </InfoGrid>
                        {facility.rulesText && <p dir="auto" className="mt-4 whitespace-pre-line rounded-control bg-bg px-4 py-3 text-small text-ink">{facility.rulesText}</p>}
                        {facility.description && <p dir="auto" className="mt-4 whitespace-pre-line text-small text-ink-2">{facility.description}</p>}
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
