/**
 * File: features/maintenance/appointments/schema.ts
 * Purpose: zod schemas of the appointment forms (same rules as the API: 15-minute steps, end after start, at most
 *          12 hours; "not in the past" is checked by the API in the company time zone and shown as its message).
 */
import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

// Book / reschedule dialog (+ contact and notes when the visit is new)
export const visitFormSchema = z
    .object({
        date: z.iso.date("Choose a date"),
        start: time,
        end: time,
        confirmed: z.boolean(), // agreed with the resident by phone
        note: z.string().trim().max(1000),
        contactResidentId: z.string(),
        notes: z.string().trim().max(1000),
    })
    .superRefine((v, ctx) => {
        if (minutes(v.end) <= minutes(v.start)) ctx.addIssue({ code: "custom", path: ["end"], message: "The end time must be after the start time" });
        else if (minutes(v.end) - minutes(v.start) > 12 * 60) ctx.addIssue({ code: "custom", path: ["end"], message: "A visit window can be at most 12 hours" });
    });
export type VisitFormValues = z.infer<typeof visitFormSchema>;

// Reason / note dialogs (no access and cancel need a reason; done / confirm a note at most)
export const reasonFormSchema = (required: boolean) =>
    z.object({ text: required ? z.string().trim().min(3, "Give a reason").max(1000) : z.string().trim().max(1000) });
export type ReasonFormValues = { text: string };

// Resident: "ask for another time"
export const requestChangeFormSchema = z.object({ note: z.string().trim().min(5, "Tell us which days or times suit you").max(1000) });
export type RequestChangeFormValues = z.infer<typeof requestChangeFormSchema>;

// Office: contact + notes of an open visit
export const visitDetailsFormSchema = z.object({ contactResidentId: z.string(), notes: z.string().trim().max(1000) });
export type VisitDetailsFormValues = z.infer<typeof visitDetailsFormSchema>;
