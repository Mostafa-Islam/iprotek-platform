"use client";
/**
 * File: features/facilities/components/my-bookings-list.tsx
 * Purpose: The resident's "My Bookings" (Step 37): their unit's bookings — upcoming first, then the last 90 days — with the
 *          facility, the time (company time zone), guests, fee / deposit, the status (waiting for approval, confirmed,
 *          rejected / cancelled with the office's reason) and "Cancel" before the facility's cut-off. A closure over a
 *          booking shows "The office will contact you". No office notes or staff names (the API never sends them).
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Ban, CalendarCheck2, CalendarPlus, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import EmptyState from "@/components/ui/empty-state";
import { formatMoney } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { cancelMyBooking } from "../actions";
import { windowText } from "../slots";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_TONE, KIND_ICON } from "../tones";
import type { MyBooking } from "../types";
import { Tx } from "@/i18n/tx";

export default function MyBookingsList({ bookings, canBook }: { bookings: MyBooking[]; canBook: boolean }) {
    const tz = useTimeZone();
    const [cancelling, setCancelling] = useState<MyBooking | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Upcoming (open, not over) first — soonest first; then the rest, newest first
    const [now] = useState(() => Date.now());
    const upcoming = bookings.filter((b) => (b.status === "REQUESTED" || b.status === "CONFIRMED") && new Date(b.endsAt).getTime() > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const past = bookings.filter((b) => !upcoming.includes(b));

    if (bookings.length === 0) {
        return (
            <EmptyState
                icon={CalendarCheck2}
                title="No bookings yet"
                description="Book the gym, pool, BBQ area or hall of your building."
                action={
                    canBook ? (
                        <Link href="/book" className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                            <CalendarPlus className="size-4" /> <Tx>Book a facility</Tx>
                        </Link>
                    ) : undefined
                }
            />
        );
    }

    const cancel = (b: MyBooking) =>
        startTransition(async () => {
            const result = await cancelMyBooking(b.id);
            if (!result.ok) return setError(result.error);
            setCancelling(null);
        });

    const card = (b: MyBooking) => {
        const Icon = KIND_ICON[b.facilityKind];
        return (
            <li key={b.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
                <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-control bg-primary-50 text-primary-600">
                            <Icon className="size-5" />
                        </span>
                        <div>
                            <p className="font-semibold text-ink">{b.facilityName}</p>
                            <p className="text-caption text-ink-3">
                                <span className="font-mono">{b.code}</span> · {b.buildingName}
                            </p>
                        </div>
                    </div>
                    <Badge tone={BOOKING_STATUS_TONE[b.status]} dot>
                        {BOOKING_STATUS_LABEL[b.status]}
                    </Badge>
                </div>
                <p className="font-medium text-ink"><Tx>{windowText(b.startsAt, b.endsAt, tz)}</Tx></p>
                <p className="mt-1 flex flex-wrap items-center gap-3 text-small text-ink-2">
                    <span className="flex items-center gap-1">
                        <Users className="size-4 text-ink-3" /> <Tx>{b.residentName}
                        {b.guests > 0 && ` + ${b.guests} guest(s)`}</Tx>
                    </span>
                    {b.fee !== undefined && <span><Tx>Fee {formatMoney(b.fee)}</Tx></span>}
                    {b.deposit !== undefined && <span><Tx>Deposit {formatMoney(b.deposit)}</Tx></span>}
                </p>
                {b.reason && (b.status === "REJECTED" || b.status === "CANCELLED") && <p className="mt-2 text-caption text-ink-3"><Tx>Reason: {b.reason}</Tx></p>}
                {b.closureFlag && <p className="mt-2 text-caption font-medium text-warning-ink"><Tx>The facility is closed at this time — the office will contact you.</Tx></p>}
                {b.canCancel ? (
                    <button type="button" onClick={() => (setError(null), setCancelling(b))} className="mt-4 inline-flex h-9 items-center gap-2 rounded-control border border-border px-4 text-small font-medium text-danger-ink hover:bg-danger-soft">
                        <Ban className="size-4" /> <Tx>Cancel booking</Tx>
                    </button>
                ) : (
                    (b.status === "REQUESTED" || b.status === "CONFIRMED") &&
                    new Date(b.startsAt).getTime() > now && <p className="mt-3 text-caption text-ink-3"><Tx>Less than {b.cancelCutoffHours} hour(s) to go — call the office to cancel.</Tx></p>
                )}
            </li>
        );
    };

    return (
        <>
            <section className="space-y-3">
                <h2 className="text-h3 font-semibold text-ink"><Tx>Upcoming ({upcoming.length})</Tx></h2>
                {upcoming.length === 0 ? <p className="text-small text-ink-3"><Tx>Nothing booked ahead.</Tx></p> : <ul className="grid gap-4 md:grid-cols-2">{upcoming.map(card)}</ul>}
            </section>
            {past.length > 0 && (
                <section className="mt-8 space-y-3">
                    <h2 className="text-h3 font-semibold text-ink"><Tx>Past and cancelled</Tx></h2>
                    <ul className="grid gap-4 md:grid-cols-2">{past.map(card)}</ul>
                </section>
            )}

            <ConfirmDialog
                open={!!cancelling}
                title="Cancel booking"
                message={<><Tx>Cancel {cancelling?.facilityName}, {cancelling ? windowText(cancelling.startsAt, cancelling.endsAt, tz) : ""}?</Tx></>}
                confirmLabel="Cancel booking"
                pending={pending}
                error={error}
                onConfirm={() => cancelling && cancel(cancelling)}
                onClose={() => setCancelling(null)}
            />
        </>
    );
}
