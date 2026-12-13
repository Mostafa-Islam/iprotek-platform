/**
 * File: app/(company)/bookings/[id]/page.tsx
 * URL: /bookings/<booking id>
 * Purpose: One facility booking (Step 37, facilities.view): header (code, status, closure clash) with the office actions
 *          (facilities.approve), the booking (facility, time in the company time zone, resident + unit, people, fee /
 *          deposit, who booked / decided, reason, override), the office notes (facilities.edit) and the timeline.
 *          Outside the user's scope → 404 page (the audit log links here).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { CalendarCheck2, History, NotebookPen } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import BookingActions from "@/features/facilities/components/booking-actions";
import OfficeNotesForm from "@/features/facilities/components/office-notes-form";
import { getBooking } from "@/features/facilities/data";
import { windowText } from "@/features/facilities/slots";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_TONE, EVENT_LABEL } from "@/features/facilities/tones";
import { formatMoney } from "@/lib/format";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function BookingPage({ params }: PageProps<"/bookings/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading booking…</p>}>
            <BookingDetail params={params} />
        </Suspense>
    );
}

async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    if (!userCan(user, "facilities.view")) forbidden();
    const booking = await getBooking(id);
    if (!booking) notFound();
    const when = windowText(booking.startsAt, booking.endsAt, tz);

    return (
        <>
            <DetailHeader
                backHref="/bookings"
                title={`${booking.facilityName} — ${when}`}
                subtitle={`${booking.code} • ${booking.residentName} · ${booking.unitNumber}`}
                badges={
                    <>
                        <Badge tone={BOOKING_STATUS_TONE[booking.status]} dot>
                            {BOOKING_STATUS_LABEL[booking.status]}
                        </Badge>
                        {booking.closureFlag && <Badge tone="danger">Closure clash — decide on the facility&apos;s Closures tab</Badge>}
                        {booking.rulesOverridden && <Badge tone="warning">Rules overridden</Badge>}
                    </>
                }
                actions={<BookingActions booking={booking} canApprove={userCan(user, "facilities.approve")} variant="buttons" summary={`${booking.residentName} (${booking.unitNumber}) · ${booking.facilityName} · ${when}`} />}
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <div className="space-y-6">
                    {/* ---------- The booking ---------- */}
                    <SectionCard icon={CalendarCheck2} title="Booking">
                        <InfoGrid>
                            <InfoItem
                                label="Facility"
                                value={
                                    <Link href={`/facilities/${booking.facilityId}`} className="text-primary-600 hover:underline">
                                        {booking.facilityName} ({booking.facilityCode})
                                    </Link>
                                }
                            />
                            <InfoItem label="Building" value={booking.buildingName} />
                            <InfoItem label="When" value={when} />
                            <InfoItem label="Resident" value={`${booking.residentName} · ${booking.unitNumber}`} />
                            <InfoItem label="People" value={booking.guests ? `${booking.pax} (${booking.guests} guest(s))` : "1"} />
                            <InfoItem label="Fee / deposit" value={[booking.fee !== undefined && `Fee ${formatMoney(booking.fee)}`, booking.deposit !== undefined && `Deposit ${formatMoney(booking.deposit)}`].filter(Boolean).join(" · ") || "Free"} />
                            <InfoItem label="Booked" value={<>{booking.source === "OFFICE" ? `${booking.bookedByName} (office)` : `${booking.bookedByName} (resident)`} · <FormattedDate value={booking.createdAt} time /></>} />
                            {booking.decidedByName && <InfoItem label="Decided" value={<>{booking.decidedByName}{booking.decidedAt && <> · <FormattedDate value={booking.decidedAt} time /></>}</>} />}
                        </InfoGrid>
                        {booking.notes && <p className="mt-4 rounded-control bg-bg px-4 py-3 text-small text-ink">Resident&apos;s note: {booking.notes}</p>}
                        {booking.reason && <p className="mt-4 rounded-control bg-bg px-4 py-3 text-small text-ink">Reason: {booking.reason}</p>}
                        {booking.closureNote && <p className="mt-4 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">Closure: {booking.closureNote}</p>}
                    </SectionCard>

                    <SectionCard icon={NotebookPen} title="Office notes" description="Never shown to residents">
                        <OfficeNotesForm bookingId={booking.id} notes={booking.officeNotes} canEdit={userCan(user, "facilities.edit")} />
                    </SectionCard>
                </div>

                {/* ---------- Timeline ---------- */}
                <SectionCard icon={History} title="Timeline">
                    <ol className="space-y-4">
                        {booking.events.map((e) => (
                            <li key={e.id} className="border-s-2 border-border ps-4">
                                <p className="font-medium text-ink">{EVENT_LABEL[e.type] ?? e.type}</p>
                                <p className="text-caption text-ink-3">
                                    {e.actorName}
                                    {e.actorType === "RESIDENT" ? " (resident)" : ""} · <FormattedDate value={e.at} time />
                                </p>
                                {e.note && <p className="mt-1 text-small text-ink-2">{e.note}</p>}
                            </li>
                        ))}
                    </ol>
                </SectionCard>
            </div>
        </>
    );
}
