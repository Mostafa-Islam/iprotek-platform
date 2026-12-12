/**
 * File: features/maintenance/defects/schema.ts
 * Purpose: Zod rules for the defect forms and dialogs (same limits as the API's defect.schema.ts): Report / Edit Defect,
 *          Convert request → defect, Assess, Send to contractor, Joint inspection, Rectified / Verify (note), Reopen, Cancel.
 *          Override / back-charge reasons are checked in the dialogs (they depend on the rule's answer).
 */
import { z } from "zod";
import { DEFECT_SEVERITIES, DEFECT_SOURCES, INSPECTION_ACTIONS } from "./types";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (message: string) => z.string().regex(DATE, message);

// What and where (also the "Convert to defect" dialog of a work request)
const whatFields = {
    title: z.string().trim().min(3, "Enter a short title (at least 3 characters)").max(150, "Maximum 150 characters"),
    description: z.string().trim().min(10, "Describe the defect (at least 10 characters)").max(4000, "Maximum 4000 characters"),
    categoryId: z.string(),
    severity: z.enum(DEFECT_SEVERITIES, { error: "Choose the severity" }),
};

export const defectFormSchema = z
    .object({
        ...whatFields,
        buildingId: z.string().min(1, "Select a building"),
        levelId: z.string(),
        unitId: z.string(),
        source: z.enum(DEFECT_SOURCES),
        reporterStaffId: z.string(),
        reporterResidentId: z.string(),
        reporterName: z.string().trim().max(100, "Maximum 100 characters"),
        reportedOn: date("Choose the reported date"),
    })
    .superRefine((v, ctx) => {
        if (v.source === "RESIDENT" && !v.reporterResidentId) ctx.addIssue({ code: "custom", path: ["reporterResidentId"], message: "Choose the resident who reported it" });
    });
export type DefectFormValues = z.infer<typeof defectFormSchema>;

export const defectFromRequestFormSchema = z.object(whatFields);
export type DefectFromRequestFormValues = z.infer<typeof defectFromRequestFormSchema>;

// Assess: eligible or not, the period, a reason (required for an override — checked in the dialog)
export const assessFormSchema = z.object({
    eligible: z.enum(["yes", "no"]),
    dlpPeriodId: z.string(),
    reason: z.string().trim().max(1000, "Maximum 1000 characters"),
});
export type AssessFormValues = z.infer<typeof assessFormSchema>;

// Send to the contractor: fix-by date (default today + the severity's days)
export const sendFormSchema = z.object({ targetDate: date("Choose the target date"), note: z.string().trim().max(2000, "Maximum 2000 characters") });
export type SendFormValues = z.infer<typeof sendFormSchema>;

// Joint inspection
export const inspectionFormSchema = z.object({
    inspectedOn: date("Choose the inspection date"),
    attendees: z.array(z.string().trim().min(2)).min(1, "Add who attended").max(20, "At most 20 names"),
    contractorRep: z.string().trim().max(100, "Maximum 100 characters"),
    findings: z.string().trim().min(5, "Write the findings (at least 5 characters)").max(4000, "Maximum 4000 characters"),
    agreedAction: z.enum(INSPECTION_ACTIONS),
    targetDate: z.union([z.literal(""), date("Use a valid date")]),
});
export type InspectionFormValues = z.infer<typeof inspectionFormSchema>;

// Rectified / Verify & close: an optional note
export const noteFormSchema = z.object({ note: z.string().trim().max(2000, "Maximum 2000 characters") });
export type NoteFormValues = z.infer<typeof noteFormSchema>;

// Reopen: what is still wrong + a new fix-by date
export const reopenFormSchema = z.object({
    reason: z.string().trim().min(5, "Say what is still wrong (at least 5 characters)").max(1000, "Maximum 1000 characters"),
    targetDate: date("Choose the new target date"),
});
export type ReopenFormValues = z.infer<typeof reopenFormSchema>;

// Cancel (before sending)
export const cancelFormSchema = z.object({ reason: z.string().trim().min(3, "Give a reason").max(1000, "Maximum 1000 characters") });
export type CancelFormValues = z.infer<typeof cancelFormSchema>;
