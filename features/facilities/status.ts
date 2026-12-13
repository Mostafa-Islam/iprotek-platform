/**
 * File: features/facilities/status.ts
 * Purpose: The facility booking status flow — ⚠ COPY of the API's src/facilities/bookings/booking-status.ts (change both).
 *          Used to show only the buttons the API will accept. Pure (no "@/" imports) so status.test.mts can run it.
 */
import type { BookingStatus } from "./types.ts";

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
    REQUESTED: ["CONFIRMED", "REJECTED", "CANCELLED"],
    CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
    COMPLETED: [],
    NO_SHOW: [],
    CANCELLED: [],
    REJECTED: [],
};

// Use the facility (capacity, closures)
export const OPEN_BOOKING_STATUSES: BookingStatus[] = ["REQUESTED", "CONFIRMED"];

export const canMoveBooking = (from: BookingStatus, to: BookingStatus) => BOOKING_TRANSITIONS[from].includes(to);

// Office buttons for a booking now: approve / reject (waiting), completed / no-show (confirmed and started), cancel (open)
export function officeActions(b: { status: BookingStatus; startsAt: string }, now: Date): { approve: boolean; reject: boolean; cancel: boolean; outcome: boolean } {
    const started = new Date(b.startsAt).getTime() <= now.getTime();
    return {
        approve: canMoveBooking(b.status, "CONFIRMED") && !started,
        reject: canMoveBooking(b.status, "REJECTED"),
        cancel: canMoveBooking(b.status, "CANCELLED"),
        outcome: canMoveBooking(b.status, "COMPLETED") && started,
    };
}
