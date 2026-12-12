"use client";
/**
 * File: features/maintenance/appointments/components/work-order-visit-card.tsx
 * Purpose: "Tenant visit" card on the work-order page (Step 35): the open visit (status, window in the company time
 *          zone, contact + phone for those who book, office notes, the resident's "another time" note) with the office
 *          actions (work-orders.edit), "Book a visit" when the work order has none, and the earlier visits with their
 *          history (moved from → to, confirmed by whom, no access with the reason).
 *          Technicians see it too (their own work orders) and can mark done / no access at the door.
 */
import { useState } from "react";
import { CalendarPlus, DoorOpen, Phone, StickyNote, TriangleAlert, UserRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import SectionCard from "@/components/ui/section-card";
import { formatDateTime } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { OPEN_APPOINTMENT_STATUSES } from "../status";
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_TONE, EVENT_LABEL } from "../tones";
import type { Appointment, AppointmentEvent, WorkOrderVisits } from "../types";
import { windowText } from "../window";
import VisitActions from "./visit-actions";
import VisitFormDialog from "./visit-form-dialog";

type WorkOrderVisitCardProps = { workOrderId: string; visits: WorkOrderVisits; canEdit: boolean };

export default function WorkOrderVisitCard({ workOrderId, visits, canEdit }: WorkOrderVisitCardProps) {
    const tz = useTimeZone();
    const [booking, setBooking] = useState(false);
    const open = visits.appointments.find((a) => OPEN_APPOINTMENT_STATUSES.includes(a.status));
    const earlier = visits.appointments.filter((a) => a !== open);

    // Nothing to show: no visit ever, and none can be booked (not a unit, common area…) → no card at all
    if (!open && earlier.length === 0 && !visits.canBook) return null;

    return (
        <SectionCard icon={DoorOpen} title="Tenant visit" description="Access to the unit agreed with the resident">
            <div className="space-y-5">
                {/* ---------- Open visit ---------- */}
                {open ? (
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={APPOINTMENT_STATUS_TONE[open.status]} dot>
                                {APPOINTMENT_STATUS_LABEL[open.status]}
                            </Badge>
                            <span className="font-semibold text-ink">{windowText(open.startsAt, open.endsAt, tz)}</span>
                            {open.rescheduleCount > 0 && <span className="text-caption text-ink-3">moved {open.rescheduleCount}×</span>}
                        </div>
                        <ContactLine appointment={open} />
                        {open.changeRequested && open.residentNote && (
                            <p className="flex gap-2 rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                                <span>
                                    <b>Resident asked for another time:</b> {open.residentNote}
                                </span>
                            </p>
                        )}
                        {open.notes && (
                            <p className="flex gap-2 text-small text-ink-2">
                                <StickyNote className="mt-0.5 size-4 shrink-0 text-ink-3" />
                                {open.notes}
                            </p>
                        )}
                        {open.confirmedAt && (
                            <p className="text-caption text-ink-3">
                                Confirmed {open.confirmedVia === "RESIDENT" ? "by the resident in the portal" : `by ${open.confirmedByName ?? "the office"} (phone)`} on {formatDateTime(open.confirmedAt, tz)}
                            </p>
                        )}
                        {canEdit && <VisitActions appointment={open} contacts={visits.contacts} variant="buttons" />}
                    </div>
                ) : visits.canBook ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-small text-ink-2">No visit is booked for this work order.</p>
                        {canEdit && (
                            <button type="button" onClick={() => setBooking(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-3 text-small font-medium text-white hover:bg-primary-700">
                                <CalendarPlus className="size-4" />
                                Book a visit
                            </button>
                        )}
                    </div>
                ) : (
                    visits.bookProblem && <p className="text-small text-ink-3">{visits.bookProblem}</p>
                )}

                {/* ---------- History of the open visit + earlier visits ---------- */}
                {(open?.events?.length || earlier.length > 0) && (
                    <details className="group rounded-control border border-border">
                        <summary className="cursor-pointer px-3 py-2 text-small font-medium text-ink-2 hover:bg-bg">
                            Visit history{earlier.length > 0 ? ` (${earlier.length} earlier visit${earlier.length === 1 ? "" : "s"})` : ""}
                        </summary>
                        <div className="space-y-4 border-t border-border p-3">
                            {[open, ...earlier].filter((a): a is Appointment => !!a).map((a) => (
                                <div key={a.id} className="space-y-1.5">
                                    {a !== open && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge tone={APPOINTMENT_STATUS_TONE[a.status]}>{APPOINTMENT_STATUS_LABEL[a.status]}</Badge>
                                            <span className="text-small text-ink-2">{windowText(a.startsAt, a.endsAt, tz)}</span>
                                            {a.outcomeNote && <span className="text-caption text-ink-3">— {a.outcomeNote}</span>}
                                        </div>
                                    )}
                                    <ol className="space-y-1 border-s border-border ps-3">
                                        {(a.events ?? []).map((e) => (
                                            <EventLine key={e.id} event={e} tz={tz} />
                                        ))}
                                    </ol>
                                </div>
                            ))}
                        </div>
                    </details>
                )}
            </div>

            {/* New visit (contact, time now or later) */}
            <Modal open={booking} onClose={() => setBooking(false)} className="max-w-xl" icon={CalendarPlus} title="Book a visit" description="With a current resident of the unit">
                <VisitFormDialog mode="new" workOrderId={workOrderId} contacts={visits.contacts} defaultContactId={visits.defaultContactId} onClose={() => setBooking(false)} />
            </Modal>
        </SectionCard>
    );
}

// Contact name + phone (phone only for users who book visits)
function ContactLine({ appointment: a }: { appointment: Appointment }) {
    return (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink-2">
            <span className="inline-flex items-center gap-1.5">
                <UserRound className="size-4 text-ink-3" />
                {a.contactName ?? "No contact"}
            </span>
            {a.contactPhone && (
                <a href={`tel:${a.contactPhone.replace(/\s/g, "")}`} dir="ltr" className="inline-flex items-center gap-1.5 text-primary-600 hover:underline">
                    <Phone className="size-4" />
                    {a.contactPhone}
                </a>
            )}
        </p>
    );
}

// One history step: "Moved: Mon 14 Dec, 09:00–11:00 → … · by Office · 12 Dec 2026, 10:05"
function EventLine({ event: e, tz }: { event: AppointmentEvent; tz: string }) {
    const when = e.startsAt ? windowText(e.startsAt, e.endsAt, tz) : null;
    const before = e.fromStartsAt ? windowText(e.fromStartsAt, e.fromEndsAt, tz) : null;
    return (
        <li className="text-caption text-ink-2">
            <b className="text-ink">{EVENT_LABEL[e.type]}</b>
            {e.type === "RESCHEDULED" && before && when ? `: ${before} → ${when}` : when && e.type !== "CHANGE_REQUESTED" ? `: ${when}` : ""}
            {e.note ? ` — ${e.note}` : ""}
            <span className="text-ink-3">
                {" "}
                · {e.actorType === "RESIDENT" ? `${e.actorName} (resident)` : e.actorName} · {formatDateTime(e.at, tz)}
            </span>
        </li>
    );
}
