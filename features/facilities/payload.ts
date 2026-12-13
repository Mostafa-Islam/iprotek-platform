/**
 * File: features/facilities/payload.ts
 * Purpose: Facility Booking form values ↔ API bodies: the facility (hours editor rows → 7 × {open, close} | null,
 *          text numbers → numbers), the office booking and the closure.
 */
import type { ClosureFormValues, FacilityFormValues, OfficeBookingFormValues } from "./schema";
import type { Facility, OpeningHours } from "./types";

// What POST / PATCH /facilities receive (same fields as the API's facility.schema.ts)
export type FacilityPayload = {
    name: string;
    nameAr: string | null;
    kind: Facility["kind"];
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
    description: string | null;
    rulesText: string | null;
    capacity: number;
    maxGuests: number;
    mode: Facility["mode"];
    slotMinutes: number | null;
    minMinutes: number;
    maxMinutes: number;
    openingHours: OpeningHours;
    minNoticeHours: number;
    maxAdvanceDays: number;
    cancelCutoffHours: number;
    maxPerDay: number | null;
    maxPerWeek: number | null;
    allowedTypes: Facility["allowedTypes"];
    requiresApproval: boolean;
    fee: number | null;
    deposit: number | null;
    status: Facility["status"];
};

const numOrNull = (v: string) => (v === "" ? null : Number(v));

export function toFacilityPayload(v: FacilityFormValues): FacilityPayload {
    const slots = v.mode === "SLOTS";
    return {
        name: v.name,
        nameAr: v.nameAr || null,
        kind: v.kind,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.unitId || null,
        description: v.description || null,
        rulesText: v.rulesText || null,
        capacity: Number(v.capacity),
        maxGuests: Number(v.maxGuests),
        mode: v.mode,
        slotMinutes: slots ? Number(v.slotMinutes) : null,
        minMinutes: slots ? Number(v.slotMinutes) : Number(v.minMinutes),
        maxMinutes: Number(v.maxMinutes),
        openingHours: v.hours.map((d) => (d.open ? { open: d.from, close: d.to } : null)),
        minNoticeHours: Number(v.minNoticeHours),
        maxAdvanceDays: Number(v.maxAdvanceDays),
        cancelCutoffHours: Number(v.cancelCutoffHours),
        maxPerDay: numOrNull(v.maxPerDay),
        maxPerWeek: numOrNull(v.maxPerWeek),
        allowedTypes: v.allowedTypes,
        requiresApproval: v.requiresApproval,
        fee: numOrNull(v.fee),
        deposit: numOrNull(v.deposit),
        status: v.status,
    };
}

const DEFAULT_DAY = { open: true, from: "06:00", to: "22:00" };

export const EMPTY_FACILITY_VALUES: FacilityFormValues = {
    name: "",
    nameAr: "",
    kind: "GYM",
    status: "ACTIVE",
    buildingId: "",
    levelId: "",
    unitId: "",
    description: "",
    rulesText: "",
    capacity: "1",
    maxGuests: "0",
    mode: "SLOTS",
    slotMinutes: "60",
    minMinutes: "60",
    maxMinutes: "120",
    hours: Array.from({ length: 7 }, () => ({ ...DEFAULT_DAY })),
    minNoticeHours: "2",
    maxAdvanceDays: "14",
    cancelCutoffHours: "24",
    maxPerDay: "1",
    maxPerWeek: "",
    allowedTypes: ["owner", "member", "master_tenant", "tenant_member"],
    requiresApproval: false,
    fee: "",
    deposit: "",
};

// Edit: the facility → form values
export function toFacilityFormValues(f: Facility): FacilityFormValues {
    const s = (n: number | undefined) => (n === undefined ? "" : String(n));
    return {
        name: f.name,
        nameAr: f.nameAr ?? "",
        kind: f.kind,
        status: f.status,
        buildingId: f.buildingId,
        levelId: f.levelId ?? "",
        unitId: f.unitId ?? "",
        description: f.description ?? "",
        rulesText: f.rulesText ?? "",
        capacity: String(f.capacity),
        maxGuests: String(f.maxGuests),
        mode: f.mode,
        slotMinutes: s(f.slotMinutes) || "60",
        minMinutes: String(f.minMinutes),
        maxMinutes: String(f.maxMinutes),
        hours: f.openingHours.map((d) => (d ? { open: true, from: d.open, to: d.close } : { ...DEFAULT_DAY, open: false })),
        minNoticeHours: String(f.minNoticeHours),
        maxAdvanceDays: String(f.maxAdvanceDays),
        cancelCutoffHours: String(f.cancelCutoffHours),
        maxPerDay: s(f.maxPerDay),
        maxPerWeek: s(f.maxPerWeek),
        allowedTypes: f.allowedTypes,
        requiresApproval: f.requiresApproval,
        fee: s(f.fee),
        deposit: s(f.deposit),
    };
}

// POST /bookings (office)
export type OfficeBookingPayload = {
    facilityId: string;
    residentId: string;
    date: string;
    start: string;
    end: string;
    guests: number;
    notes: string | null;
    officeNotes: string | null;
    overrideReason: string | null;
};

export function toOfficeBookingPayload(v: OfficeBookingFormValues): OfficeBookingPayload {
    return {
        facilityId: v.facilityId,
        residentId: v.residentId,
        date: v.date,
        start: v.start,
        end: v.end,
        guests: Number(v.guests),
        notes: v.notes || null,
        officeNotes: v.officeNotes || null,
        overrideReason: v.override ? v.overrideReason : null,
    };
}

// POST /facility-closures
export type ClosurePayload = { facilityId: string | null; buildingId: string | null; startDate: string; startTime: string; endDate: string; endTime: string; reason: string };

export function toClosurePayload(v: ClosureFormValues, facility: { id: string; buildingId: string }): ClosurePayload {
    return {
        facilityId: v.wholeBuilding ? null : facility.id,
        buildingId: v.wholeBuilding ? facility.buildingId : null,
        startDate: v.startDate,
        startTime: v.startTime,
        endDate: v.endDate,
        endTime: v.endTime,
        reason: v.reason,
    };
}
