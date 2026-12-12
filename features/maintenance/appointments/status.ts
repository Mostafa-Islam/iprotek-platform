/**
 * File: features/maintenance/appointments/status.ts
 * Purpose: The appointment status flow — ⚠ COPY of the API's src/maintenance/appointments/appointment-status.ts
 *          (change both). Used to show only the buttons the API will accept, and the work order's "start" warning.
 *          Pure (no imports with "@/") so status.test.mts can run it with node --test.
 */
import type { AppointmentStatus } from "./types.ts";

export const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
    TO_BOOK: ["PROPOSED", "CONFIRMED", "CANCELLED"],
    PROPOSED: ["CONFIRMED", "PROPOSED", "TO_BOOK", "DONE", "NO_ACCESS", "CANCELLED"],
    CONFIRMED: ["CONFIRMED", "PROPOSED", "TO_BOOK", "DONE", "NO_ACCESS", "CANCELLED"],
    DONE: [],
    NO_ACCESS: [],
    CANCELLED: [],
};

export const OPEN_APPOINTMENT_STATUSES: AppointmentStatus[] = ["TO_BOOK", "PROPOSED", "CONFIRMED"];
export const SCHEDULED_STATUSES: AppointmentStatus[] = ["PROPOSED", "CONFIRMED"];

export const canMoveAppointment = (from: AppointmentStatus, to: AppointmentStatus) => APPOINTMENT_TRANSITIONS[from].includes(to);

// Starting a work order whose visit isn't confirmed → a warning (never a block; the API doesn't block either)
export function startWarning(visit: { status: AppointmentStatus } | null | undefined): string | null {
    if (!visit) return null;
    if (visit.status === "TO_BOOK") return "No visit time is booked with the resident yet.";
    if (visit.status === "PROPOSED") return "The visit time isn't confirmed by the resident yet.";
    return null;
}
