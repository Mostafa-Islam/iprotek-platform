/**
 * File: features/leasing/owner-billing/schema.ts
 * Purpose: Form rules of a draft owner invoice (Step 40): the extra works and the notes, same limits as the API.
 */
import { z } from "zod";
import { amount } from "../rent/schema";

export const draftInvoiceFormSchema = z.object({
    extraWorks: z.array(z.object({ description: z.string().trim().min(3, "Describe the work").max(300), amount, reference: z.string().trim().max(100) })).max(100, "At most 100 lines"),
    notes: z.string().trim().max(2000),
});
export type DraftInvoiceFormValues = z.infer<typeof draftInvoiceFormSchema>;
