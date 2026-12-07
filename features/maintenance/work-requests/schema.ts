/**
 * File: features/maintenance/work-requests/schema.ts
 * Purpose: Zod rules for the Send / Edit Work Request form and the Reject dialog (same limits as the API).
 *          Photos are checked here only by count / size; the API checks the real type (magic bytes).
 */
import { z } from "zod";
import { WO_PRIORITIES } from "../work-orders/types";

export const workRequestFormSchema = z.object({
    title: z.string().trim().min(3, "Enter a short title (at least 3 characters)").max(150, "Maximum 150 characters"),
    description: z.string().trim().min(10, "Describe the problem (at least 10 characters)").max(4000, "Maximum 4000 characters"),
    categoryId: z.string(),
    priority: z.union([z.enum(WO_PRIORITIES), z.literal("")]),
    buildingId: z.string().min(1, "Select a building"),
    levelId: z.string(),
    unitId: z.string(),
});
export type WorkRequestFormValues = z.infer<typeof workRequestFormSchema>;

export const rejectFormSchema = z.object({
    reason: z.string().trim().min(5, "Give a reason (at least 5 characters)").max(1000, "Maximum 1000 characters"),
});
export type RejectFormValues = z.infer<typeof rejectFormSchema>;
