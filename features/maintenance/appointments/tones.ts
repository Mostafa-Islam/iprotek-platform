/**
 * File: features/maintenance/appointments/tones.ts
 * Purpose: Labels and badge colours of appointment statuses, quick views and history steps (client-safe).
 *          Colours mean something: to book = warning, confirmed / done = success, no access = danger.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { AppointmentEvent, AppointmentStatus, AppointmentView } from "./types";

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
    TO_BOOK: "To book",
    PROPOSED: "Proposed",
    CONFIRMED: "Confirmed",
    DONE: "Done",
    NO_ACCESS: "No access",
    CANCELLED: "Cancelled",
};

export const APPOINTMENT_STATUS_TONE: Record<AppointmentStatus, BadgeTone> = {
    TO_BOOK: "warning",
    PROPOSED: "primary",
    CONFIRMED: "success",
    DONE: "neutral",
    NO_ACCESS: "danger",
    CANCELLED: "neutral",
};

export const APPOINTMENT_VIEW_LABEL: Record<AppointmentView, string> = {
    "to-book": "To book",
    today: "Today",
    week: "Next 7 days",
    "no-access": "No access (30 days)",
};

// One line per history step (the card's "History")
export const EVENT_LABEL: Record<AppointmentEvent["type"], string> = {
    CREATED: "Visit to book",
    PROPOSED: "Time proposed",
    RESCHEDULED: "Moved",
    CONFIRMED: "Confirmed",
    CHANGE_REQUESTED: "Resident asked for another time",
    CONTACT_CHANGED: "Contact changed",
    DONE: "Done",
    NO_ACCESS: "No access",
    CANCELLED: "Cancelled",
};
