/**
 * File: features/facilities/schema.ts
 * Purpose: Zod rules of the Facility Booking forms (same limits as the API's facility / booking / closure schemas):
 *          Add / Edit Facility, Book for a resident, the resident's booking, closures, reasons and blocked units.
 *          The API checks everything again (place, hours, capacity, limits…).
 */
import { z } from "zod";
import { FACILITY_KINDS, RESIDENT_TYPES } from "./types";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;
const whole = (min: number, max: number, label: string) =>
    z
        .string()
        .trim()
        .refine((v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max, `${label}: a whole number from ${min} to ${max}`);
const optionalWhole = (min: number, max: number, label: string) =>
    z
        .string()
        .trim()
        .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max), `${label}: empty or ${min}–${max}`);
const money = z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 1_000_000), "Enter an amount in QAR (2 decimals)");

// One weekday row of the hours editor
const dayRow = z.object({ open: z.boolean(), from: z.string().regex(TIME), to: z.string().regex(TIME) });

export const facilityFormSchema = z
    .object({
        name: z.string().trim().min(2, "Name is required").max(100, "Maximum 100 characters"),
        nameAr: z.string().trim().max(100, "Maximum 100 characters"),
        kind: z.enum(FACILITY_KINDS),
        status: z.enum(["ACTIVE", "INACTIVE"]),
        buildingId: z.string().min(1, "Select a building"),
        levelId: z.string(),
        unitId: z.string(), // common area ("" = a building-level space)
        description: z.string().trim().max(2000, "Maximum 2000 characters"),
        rulesText: z.string().trim().max(4000, "Maximum 4000 characters"),
        capacity: whole(1, 500, "Capacity"),
        maxGuests: whole(0, 50, "Guests"),
        mode: z.enum(["SLOTS", "FLEXIBLE"]),
        slotMinutes: z.string(),
        minMinutes: z.string(),
        maxMinutes: z.string(),
        hours: z.array(dayRow).length(7),
        minNoticeHours: whole(0, 168, "Notice"),
        maxAdvanceDays: whole(1, 365, "Days ahead"),
        cancelCutoffHours: whole(0, 168, "Cancel cut-off"),
        maxPerDay: optionalWhole(1, 10, "Per day"),
        maxPerWeek: optionalWhole(1, 50, "Per week"),
        allowedTypes: z.array(z.enum(RESIDENT_TYPES)).min(1, "Choose who may book"),
        requiresApproval: z.boolean(),
        fee: money,
        deposit: money,
    })
    .superRefine((v, ctx) => {
        const n = (s: string) => Number(s);
        if (v.mode === "SLOTS") {
            if (!v.slotMinutes) ctx.addIssue({ code: "custom", path: ["slotMinutes"], message: "Choose the slot length" });
            else if (n(v.maxMinutes) % n(v.slotMinutes) !== 0 || n(v.maxMinutes) < n(v.slotMinutes)) {
                ctx.addIssue({ code: "custom", path: ["maxMinutes"], message: "The longest booking must be a whole number of slots" });
            }
        } else if (n(v.maxMinutes) < n(v.minMinutes)) {
            ctx.addIssue({ code: "custom", path: ["maxMinutes"], message: "The longest booking can't be shorter than the shortest" });
        }
        v.hours.forEach((d, i) => {
            if (d.open && d.to <= d.from && d.to !== "24:00") ctx.addIssue({ code: "custom", path: ["hours", i, "to"], message: "Closes after it opens" });
        });
        if (!v.hours.some((d) => d.open)) ctx.addIssue({ code: "custom", path: ["hours"], message: "Open the facility on at least one day" });
        if (v.maxPerDay && v.maxPerWeek && n(v.maxPerWeek) < n(v.maxPerDay)) ctx.addIssue({ code: "custom", path: ["maxPerWeek"], message: "Can't be lower than the daily limit" });
    });
export type FacilityFormValues = z.infer<typeof facilityFormSchema>;

// Book for a resident (office) — the override box needs facilities.approve and a reason
export const officeBookingFormSchema = z
    .object({
        facilityId: z.string().min(1, "Select a facility"),
        residentId: z.string().min(1, "Select the resident"),
        date: z.string().regex(DATE, "Choose the date"),
        start: z.string().regex(TIME, "Choose the start"),
        end: z.string().regex(TIME, "Choose the end"),
        guests: whole(0, 50, "Guests"),
        notes: z.string().trim().max(1000, "Maximum 1000 characters"),
        officeNotes: z.string().trim().max(1000, "Maximum 1000 characters"),
        override: z.boolean(),
        overrideReason: z.string().trim().max(500, "Maximum 500 characters"),
    })
    .superRefine((v, ctx) => {
        if (v.end <= v.start && v.end !== "24:00") ctx.addIssue({ code: "custom", path: ["end"], message: "Ends after it starts" });
        if (v.override && v.overrideReason.length < 10) ctx.addIssue({ code: "custom", path: ["overrideReason"], message: "Give a reason of at least 10 characters" });
    });
export type OfficeBookingFormValues = z.infer<typeof officeBookingFormSchema>;

// The resident's booking dialog (start comes from the chosen cell)
export const myBookingFormSchema = z.object({
    end: z.string().regex(TIME, "Choose until when"),
    guests: whole(0, 50, "Guests"),
    notes: z.string().trim().max(1000, "Maximum 1000 characters"),
});
export type MyBookingFormValues = z.infer<typeof myBookingFormSchema>;

// Add closure: one facility, or every facility of its building
export const closureFormSchema = z
    .object({
        wholeBuilding: z.boolean(),
        startDate: z.string().regex(DATE, "Choose the start date"),
        startTime: z.string().regex(TIME),
        endDate: z.string().regex(DATE, "Choose the end date"),
        endTime: z.string().regex(TIME),
        reason: z.string().trim().min(3, "Give a reason").max(500, "Maximum 500 characters"),
    })
    .superRefine((v, ctx) => {
        if (`${v.endDate} ${v.endTime}` <= `${v.startDate} ${v.startTime}`) ctx.addIssue({ code: "custom", path: ["endDate"], message: "Ends after it starts" });
    });
export type ClosureFormValues = z.infer<typeof closureFormSchema>;

// A required reason (reject, cancel, closure decisions, block a unit) or an optional note (approve, outcome)
export const textFormSchema = (required: boolean) =>
    z.object({ text: required ? z.string().trim().min(3, "Give a reason").max(1000, "Maximum 1000 characters") : z.string().trim().max(1000, "Maximum 1000 characters") });
export type TextFormValues = { text: string };

// Block a unit
export const blockUnitFormSchema = z.object({
    unitId: z.string().min(1, "Select a unit"),
    reason: z.string().trim().min(3, "Give a reason").max(500, "Maximum 500 characters"),
});
export type BlockUnitFormValues = z.infer<typeof blockUnitFormSchema>;
