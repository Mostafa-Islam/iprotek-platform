/**
 * File: features/communication/schema.ts
 * Purpose: Form rules of announcements, newsletters and events (Step 42) — the same limits and messages as the API, which checks
 *          everything again. Empty text fields ("") become null in payload.ts.
 */
import { z } from "zod";

// ---------- Shared fields ----------
const title = z.string().trim().min(3, "At least 3 characters").max(150, "Maximum 150 characters");
const body = z.string().trim().min(1, "Write a text").max(10_000, "Maximum 10,000 characters");

const audience = z
    .object({
        wholeCompany: z.boolean(),
        groups: z.array(z.enum(["OWNER", "TENANT", "FAMILY"])),
        targets: z.array(z.object({ buildingId: z.string(), levelId: z.string().nullable(), unitId: z.string().nullable() })).max(1_000, "At most 1,000 places"),
    })
    .refine((a) => a.wholeCompany || a.targets.length > 0, { message: "Choose who it is for" });

// ---------- Announcement ----------
export const announcementFormSchema = z
    .object({
        title,
        body,
        priority: z.enum(["NORMAL", "IMPORTANT"]),
        pinned: z.boolean(),
        startsOn: z.string().min(1, "Choose a date"),
        endsOn: z.string(), // "" = no end
        audience,
    })
    .refine((a) => !a.endsOn || a.endsOn >= a.startsOn, { message: "The end date must be on or after the start date", path: ["endsOn"] });
export type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;

// ---------- Newsletter ----------
export const newsletterFormSchema = z.object({ kind: z.enum(["NEWSLETTER", "MEMO"]), title, body, audience });
export type NewsletterFormValues = z.infer<typeof newsletterFormSchema>;

// ---------- Event (times = datetime-local fields, company time zone) ----------
export const eventFormSchema = z
    .object({
        title,
        description: body,
        placeUnitId: z.string(), // "" = free text
        placeText: z.string().trim().max(200, "Maximum 200 characters"),
        startsAt: z.string().min(1, "Choose a date and time"),
        endsAt: z.string().min(1, "Choose a date and time"),
        rsvpEnabled: z.boolean(),
        rsvpDeadline: z.string(), // "" = until the start
        capacity: z.string().regex(/^\d*$/, "Whole number"), // "" = no limit
        audience,
    })
    .refine((e) => e.endsAt > e.startsAt, { message: "The end must be after the start", path: ["endsAt"] })
    .refine((e) => e.placeUnitId || e.placeText, { message: "Choose a common area or type a place", path: ["placeText"] })
    .refine((e) => !e.rsvpEnabled || !e.rsvpDeadline || e.rsvpDeadline <= e.startsAt, { message: "The last day to answer must be before the start", path: ["rsvpDeadline"] })
    .refine((e) => !e.rsvpEnabled || !e.capacity || (Number(e.capacity) >= 1 && Number(e.capacity) <= 100_000), { message: "From 1 to 100,000", path: ["capacity"] });
export type EventFormValues = z.infer<typeof eventFormSchema>;
