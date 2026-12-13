/**
 * File: features/facilities/tones.ts
 * Purpose: Labels, icons and badge colours of the Facility Booking module (client-safe).
 *          Colours mean something: waiting = warning, confirmed / completed = success, no-show / closure = danger.
 */
import { Baby, Briefcase, Dumbbell, Flame, LandPlot, PartyPopper, Waves, Warehouse, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { BookingStatus, BookingView, CellState, FacilityKind, ResidentType } from "./types";

export const KIND_LABEL: Record<FacilityKind, string> = {
    GYM: "Gym",
    POOL: "Swimming pool",
    BBQ: "BBQ area",
    HALL: "Function hall",
    COURT: "Sports court",
    MEETING_ROOM: "Meeting room",
    PLAYGROUND: "Playground",
    OTHER: "Other",
};

export const KIND_ICON: Record<FacilityKind, LucideIcon> = {
    GYM: Dumbbell,
    POOL: Waves,
    BBQ: Flame,
    HALL: PartyPopper,
    COURT: LandPlot,
    MEETING_ROOM: Briefcase,
    PLAYGROUND: Baby,
    OTHER: Warehouse,
};

export const KIND_OPTIONS = (Object.keys(KIND_LABEL) as FacilityKind[]).map((value) => ({ value, label: KIND_LABEL[value] }));

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
    REQUESTED: "Waiting for approval",
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    NO_SHOW: "No-show",
    CANCELLED: "Cancelled",
    REJECTED: "Rejected",
};

export const BOOKING_STATUS_TONE: Record<BookingStatus, BadgeTone> = {
    REQUESTED: "warning",
    CONFIRMED: "success",
    COMPLETED: "neutral",
    NO_SHOW: "danger",
    CANCELLED: "neutral",
    REJECTED: "danger",
};

export const BOOKING_STATUS_OPTIONS = (Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((value) => ({ value, label: BOOKING_STATUS_LABEL[value] }));

export const BOOKING_VIEW_LABEL: Record<BookingView, string> = {
    "to-approve": "To approve",
    today: "Today",
    upcoming: "Next 14 days",
    closure: "Closure clashes",
    ended: "Ended — mark the outcome",
};

export const RESIDENT_TYPE_LABEL: Record<ResidentType, string> = {
    owner: "Unit owners",
    member: "Unit members",
    master_tenant: "Master tenants",
    tenant_member: "Tenant members",
};

// Grid cells: background + text by state
export const CELL_CLASS: Record<CellState, string> = {
    free: "border-success-line bg-success-soft text-success-ink hover:border-success",
    full: "border-danger-line bg-danger-soft text-danger-ink",
    closed: "border-border bg-bg text-ink-3 line-through",
    past: "border-border bg-bg text-ink-3",
};

export const CELL_LABEL: Record<CellState, string> = { free: "Free", full: "Full", closed: "Closed", past: "Past" };

// Timeline lines (booking page)
export const EVENT_LABEL: Record<string, string> = {
    CREATED: "Booked",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
    COMPLETED: "Marked completed",
    NO_SHOW: "Marked no-show",
    CLOSURE_FLAGGED: "A closure covers this booking",
    CLOSURE_KEPT: "Kept despite the closure",
};

// 90 → "1 h 30 min"
export function durationText(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
}

// "Exclusive" or "Shared — 10 places"
export const capacityText = (capacity: number) => (capacity <= 1 ? "Exclusive (one booking at a time)" : `Shared — ${capacity} places`);
