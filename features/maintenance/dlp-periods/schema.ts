/**
 * File: features/maintenance/dlp-periods/schema.ts
 * Purpose: Zod rules for the Add / Edit DLP Period form and the Close dialog (same limits as the API's
 *          dlp-period.schema.ts). The API also checks the building / levels / units / contractor.
 */
import { z } from "zod";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const dlpPeriodFormSchema = z
    .object({
        buildingId: z.string().min(1, "Select a building"),
        coverage: z.enum(["whole", "some"]), // whole building, or only some levels / units
        levelIds: z.array(z.string()),
        unitIds: z.array(z.string()),
        vendorId: z.string().min(1, "Select the contractor"),
        contractRef: z.string().trim().max(100, "Maximum 100 characters"),
        handoverDate: z.string().regex(DATE, "Choose the handover date"),
        endDate: z.union([z.literal(""), z.string().regex(DATE, "Use a valid date")]), // "" = handover + the default months
        retentionAmount: z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 9_999_999_999), "Enter an amount in QAR (2 decimals)"),
        retentionNotes: z.string().trim().max(1000, "Maximum 1000 characters"),
        notes: z.string().trim().max(2000, "Maximum 2000 characters"),
    })
    .superRefine((v, ctx) => {
        if (v.coverage === "some" && !v.levelIds.length && !v.unitIds.length) ctx.addIssue({ code: "custom", path: ["levelIds"], message: "Choose at least one level or unit" });
        if (v.endDate && v.handoverDate && v.endDate <= v.handoverDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date must be after the handover date" });
    });
export type DlpPeriodFormValues = z.infer<typeof dlpPeriodFormSchema>;

// Close dialog: an optional note (final certificate number, retention released…)
export const closePeriodFormSchema = z.object({ note: z.string().trim().max(1000, "Maximum 1000 characters") });
export type ClosePeriodFormValues = z.infer<typeof closePeriodFormSchema>;
