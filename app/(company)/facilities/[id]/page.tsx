/**
 * File: app/(company)/facilities/[id]/page.tsx
 * URL: /facilities/<facility id>  (?tab=availability|bookings|closures|details|photos · ?from=YYYY-MM-DD&days=1|7 = the grid)
 * Purpose: One facility (Step 37, facilities.view): header (main photo, kind, status, approval) with "Book for a resident"
 *          (facilities.create) and ⋯ Edit / Bookings / Deactivate / Delete; tabs Availability (day / week grid + who
 *          booked), Bookings (this facility's, with the office actions), Closures (add, cancel / keep, remove — this
 *          facility's and its building's), Details (rules), Photos. Outside the user's scope → 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { z } from "zod";
import { CalendarClock, Dumbbell, ScrollText, Wallet } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import Tabs from "@/components/ui/tabs";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AvailabilityGrid from "@/features/facilities/components/availability-grid";
import BookForResidentButton from "@/features/facilities/components/book-for-resident-button";
import BookingsTable from "@/features/facilities/components/bookings-table";
import ClosuresPanel from "@/features/facilities/components/closures-panel";
import FacilityPhotos from "@/features/facilities/components/facility-photos";
import FacilityRowActions from "@/features/facilities/components/facility-row-actions";
import { getAvailability, getBookingFormOptions, getBookings, getClosures, getFacility, getFacilityFormOptions } from "@/features/facilities/data";
import { facilityPhotoUrl } from "@/features/facilities/paths";
import { hoursText } from "@/features/facilities/slots";
import { capacityText, durationText, KIND_ICON, KIND_LABEL, RESIDENT_TYPE_LABEL } from "@/features/facilities/tones";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

const TABS = ["availability", "bookings", "closures", "details", "photos"] as const;

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function FacilityPage({ params, searchParams }: PageProps<"/facilities/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading facility…</p>}>
            <FacilityDetail params={params} searchParams={searchParams} />
        </Suspense>
    );
}

async function FacilityDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { id } = await params;
    const query = await searchParams;
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) return <EmptyState icon={Dumbbell} title="Module not enabled" description="Facility booking isn't part of your company's subscription." />;
    if (!userCan(user, "facilities.view")) forbidden();

    // Grid position from the URL (checked; bad values → today, one day)
    const from = pickOne(query.from, z.iso.date());
    const days = pickOne(query.days, z.enum(["1", "7"])) === "7" ? 7 : 1;
    const tab = pickOne(query.tab, z.enum(TABS)) ?? (query.from ? "availability" : undefined);

    const facility = await getFacility(id);
    if (!facility) notFound();
    const can = { create: userCan(user, "facilities.create"), edit: userCan(user, "facilities.edit"), delete: userCan(user, "facilities.delete"), approve: userCan(user, "facilities.approve") };
    const [availability, bookings, closures, options, bookingOptions] = await Promise.all([
        getAvailability(id, from, days),
        getBookings({ facilityId: id }),
        getClosures({ buildingId: facility.buildingId }),
        can.edit ? getFacilityFormOptions() : undefined,
        can.create ? getBookingFormOptions() : undefined,
    ]);
    const today = availability?.today ?? bookings.today;
    const Icon = KIND_ICON[facility.kind];

    return (
        <>
            <DetailHeader
                backHref="/facilities"
                title={facility.name}
                subtitle={`${facility.code} • ${facility.buildingName}${facility.unitNumber ? ` · ${facility.unitNumber}` : ""}`}
                media={
                    facility.mainPhotoId ? (
                        // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                        <img src={facilityPhotoUrl(facility.id, facility.mainPhotoId)} alt="" className="size-14 rounded-card border border-border object-cover" />
                    ) : (
                        <span className="grid size-14 place-items-center rounded-card bg-primary-50 text-primary-600">
                            <Icon className="size-7" />
                        </span>
                    )
                }
                badges={
                    <>
                        <Badge tone={facility.status === "ACTIVE" ? "success" : "neutral"} dot>
                            {facility.status === "ACTIVE" ? "Taking bookings" : "Inactive"}
                        </Badge>
                        <Badge tone="primary">{KIND_LABEL[facility.kind]}</Badge>
                        {facility.requiresApproval && <Badge tone="warning">Needs approval</Badge>}
                    </>
                }
                actions={
                    <div className="flex items-center gap-2">
                        {bookingOptions && facility.status === "ACTIVE" && <BookForResidentButton options={bookingOptions} facilityId={facility.id} today={today} />}
                        <FacilityRowActions facility={facility} options={options} can={can} afterDelete="/facilities" />
                    </div>
                }
            />

            <Tabs
                defaultId={tab}
                items={[
                    {
                        id: "availability",
                        label: "Availability",
                        content: availability ? (
                            <AvailabilityGrid availability={availability} from={from ?? availability.today} days={days} baseHref={`/facilities/${facility.id}?tab=availability`} capacity={facility.capacity} />
                        ) : (
                            <p className="text-small text-ink-3">The availability couldn&apos;t be loaded.</p>
                        ),
                    },
                    { id: "bookings", label: "Bookings", count: bookings.bookings.length, content: <BookingsTable data={bookings.bookings} canApprove={can.approve} hideFacility /> },
                    {
                        id: "closures",
                        label: "Closures",
                        count: closures.filter((c) => c.facilityId === facility.id || c.wholeBuilding).length,
                        content: (
                            <ClosuresPanel
                                closures={closures.filter((c) => c.facilityId === facility.id || c.wholeBuilding)}
                                facility={{ id: facility.id, name: facility.name, buildingId: facility.buildingId, buildingName: facility.buildingName }}
                                can={can}
                                today={today}
                            />
                        ),
                    },
                    {
                        id: "details",
                        label: "Details",
                        content: (
                            <div className="grid gap-6 xl:grid-cols-2">
                                <SectionCard icon={CalendarClock} title="How it is booked">
                                    <InfoGrid>
                                        <InfoItem label="Capacity" value={capacityText(facility.capacity)} />
                                        <InfoItem label="Guests per booking" value={facility.maxGuests ? `Up to ${facility.maxGuests}` : "No guests"} />
                                        <InfoItem label="Times" value={facility.mode === "SLOTS" && facility.slotMinutes ? `${durationText(facility.slotMinutes)} slots` : `Free start / end, at least ${durationText(facility.minMinutes)}`} />
                                        <InfoItem label="Longest booking" value={durationText(facility.maxMinutes)} />
                                        <InfoItem label="Opening hours" value={hoursText(facility.openingHours)} />
                                        <InfoItem label="Approval" value={facility.requiresApproval ? "The office approves residents' bookings" : "Confirmed at once"} />
                                    </InfoGrid>
                                </SectionCard>
                                <SectionCard icon={ScrollText} title="Booking rules">
                                    <InfoGrid>
                                        <InfoItem label="Notice" value={facility.minNoticeHours ? `At least ${facility.minNoticeHours} hour(s) ahead` : "None"} />
                                        <InfoItem label="Days ahead" value={`At most ${facility.maxAdvanceDays}`} />
                                        <InfoItem label="Cancel cut-off" value={`${facility.cancelCutoffHours} hour(s) before`} />
                                        <InfoItem label="Per unit" value={[facility.maxPerDay && `${facility.maxPerDay} a day`, facility.maxPerWeek && `${facility.maxPerWeek} a week`].filter(Boolean).join(" · ") || "No limit"} />
                                        <InfoItem label="Who may book" value={facility.allowedTypes.map((t) => RESIDENT_TYPE_LABEL[t]).join(", ")} />
                                    </InfoGrid>
                                    {facility.rulesText && <p className="mt-4 whitespace-pre-line rounded-control bg-bg px-4 py-3 text-small text-ink">{facility.rulesText}</p>}
                                </SectionCard>
                                <SectionCard icon={Wallet} title="Fee and deposit" description="Recorded on each booking — payments come later">
                                    <InfoGrid>
                                        <InfoItem label="Fee" value={facility.fee !== undefined ? formatMoney(facility.fee) : "Free"} />
                                        <InfoItem label="Deposit" value={facility.deposit !== undefined ? formatMoney(facility.deposit) : "None"} />
                                    </InfoGrid>
                                    {facility.description && <p className="mt-4 whitespace-pre-line text-small text-ink-2">{facility.description}</p>}
                                </SectionCard>
                            </div>
                        ),
                    },
                    { id: "photos", label: "Photos", count: facility.photos.length, content: <FacilityPhotos facilityId={facility.id} photos={facility.photos} canEdit={can.edit} /> },
                ]}
            />
        </>
    );
}
