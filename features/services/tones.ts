/**
 * File: features/services/tones.ts
 * Purpose: Labels, icons, badge colours and small texts of the Resident Services module (Step 43, client-safe). Colours mean something:
 *          waiting = warning, done / good = success, rejected / damaged = danger.
 */
import { Car, ConciergeBell, Sparkles, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import { formatDate, formatMoney, formatTime } from "@/lib/format";
import type { Condition, InspectionKind, InspectionStatus, MeterType, OpeningHours, RequestStatus, RequestView, ResidentType, ServiceCategory } from "./types";

export const CATEGORY_LABEL: Record<ServiceCategory, string> = { CLEANING: "Cleaning", CAR_WASH: "Car wash", OTHER: "Other" };
export const CATEGORY_ICON: Record<ServiceCategory, LucideIcon> = { CLEANING: Sparkles, CAR_WASH: Car, OTHER: ConciergeBell };
export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABEL) as ServiceCategory[]).map((value) => ({ value, label: CATEGORY_LABEL[value] }));

export const RESIDENT_TYPE_LABEL: Record<ResidentType, string> = { owner: "Unit owners", member: "Unit members", master_tenant: "Master tenants", tenant_member: "Tenant members" };

// ---------- Requests ----------

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = { REQUESTED: "Waiting for approval", APPROVED: "Approved", REJECTED: "Rejected", SCHEDULED: "Scheduled", IN_PROGRESS: "In progress", DONE: "Done", CANCELLED: "Cancelled" };
export const REQUEST_STATUS_TONE: Record<RequestStatus, BadgeTone> = { REQUESTED: "warning", APPROVED: "indigo", REJECTED: "danger", SCHEDULED: "primary", IN_PROGRESS: "purple", DONE: "success", CANCELLED: "neutral" };
export const REQUEST_STATUS_OPTIONS = (Object.keys(REQUEST_STATUS_LABEL) as RequestStatus[]).map((value) => ({ value, label: REQUEST_STATUS_LABEL[value] }));
export const REQUEST_VIEW_LABEL: Record<RequestView, string> = { "to-approve": "To approve", "to-assign": "To assign", today: "Today", upcoming: "Next 14 days" };
export const EVENT_LABEL: Record<string, string> = { CREATED: "Ordered", APPROVED: "Approved", REJECTED: "Rejected", ASSIGNED: "Assigned to", STARTED: "Started", DONE: "Done", CANCELLED: "Cancelled", CHARGED: "Charge" };

// ---------- Forms ----------

export const KIND_LABEL: Record<InspectionKind, string> = { MOVE_IN: "Move-in", MOVE_OUT: "Move-out" };
export const KIND_TONE: Record<InspectionKind, BadgeTone> = { MOVE_IN: "teal", MOVE_OUT: "purple" };
export const INSPECTION_STATUS_LABEL: Record<InspectionStatus, string> = { OPEN: "Open", SIGNED: "Signed by both", UNSIGNED: "Closed, not signed by the resident", CANCELLED: "Cancelled" };
export const INSPECTION_STATUS_TONE: Record<InspectionStatus, BadgeTone> = { OPEN: "warning", SIGNED: "success", UNSIGNED: "indigo", CANCELLED: "neutral" };
export const INSPECTION_STATUS_OPTIONS = (Object.keys(INSPECTION_STATUS_LABEL) as InspectionStatus[]).map((value) => ({ value, label: INSPECTION_STATUS_LABEL[value] }));
export const CONDITION_LABEL: Record<Condition, string> = { GOOD: "Good", FAIR: "Fair", DAMAGED: "Damaged" };
export const CONDITION_TONE: Record<Condition, BadgeTone> = { GOOD: "success", FAIR: "warning", DAMAGED: "danger" };
export const METER_LABEL: Record<MeterType, string> = { ELECTRICITY: "Electricity (kWh)", WATER: "Water (m³)" };

// ---------- Texts ----------

// "14 Dec 2026, 18:00–19:00" in the company time zone
export const visitText = (startsAt: string, endsAt: string, tz: string) => `${formatDate(startsAt, tz)}, ${formatTime(startsAt, tz)}–${formatTime(endsAt, tz)}`;

export const priceText = (price: number | null) => (price === null ? "Free" : formatMoney(price));

// 90 → "1 h 30 min"
export function durationText(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Days with the same hours together: "Sun–Thu 08:00–18:00 · Fri closed · Sat 08:00–18:00"
export function hoursText(hours: OpeningHours): string {
    const text = (i: number) => (hours[i] ? `${hours[i].open}–${hours[i].close}` : "closed");
    const groups: { from: number; to: number; text: string }[] = [];
    for (let i = 0; i < 7; i++) {
        const last = groups.at(-1);
        if (last?.text === text(i)) last.to = i;
        else groups.push({ from: i, to: i, text: text(i) });
    }
    return groups.map((g) => `${g.from === g.to ? DAYS[g.from] : `${DAYS[g.from]}–${DAYS[g.to]}`} ${g.text}`).join(" · ");
}

// "2026-12-14" + n days
export function shiftDate(date: string, days: number): string {
    const d = new Date(`${date}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}
