/**
 * File: features/maintenance/parts/schema.ts
 * Purpose: Zod rules for the Add / Edit Part form and the stock dialogs (receive / adjust / transfer)
 *          and the "Issue part" form on a work order. Same rules as the API (part.schema.ts + stock-math.ts):
 *          at most 2 decimals; pcs / box / set are whole numbers (checked where the unit is known).
 */
import { z } from "zod";
import { PART_UNITS, WHOLE_UNITS, type PartUnit } from "./types";
import { UNIT_LABEL } from "./tones";

// Amount typed as text: "", "12", "12.5", "12.50"
const AMOUNT = /^\d{1,10}(\.\d{1,2})?$/;
export const amountText = z.string().trim().regex(AMOUNT, "A number like 12.50");

// null = fine; otherwise the message (quantity typed as text, unit of the part)
export function quantityProblem(text: string, unit: PartUnit, { allowZero = false } = {}): string | null {
    if (!AMOUNT.test(text.trim())) return "A number like 3 or 2.5";
    const n = Number(text);
    if (!allowZero && n === 0) return "Quantity must be more than 0";
    if (WHOLE_UNITS.includes(unit) && !Number.isInteger(n)) return `Use whole numbers for ${UNIT_LABEL[unit]}`;
    return null;
}

export const partFormSchema = z
    .object({
        name: z.string().trim().min(2, "Enter the part name").max(120, "Maximum 120 characters"),
        categoryId: z.string().min(1, "Select a part category"),
        partNumber: z.string().trim().max(60, "Maximum 60 characters"),
        brand: z.string().trim().max(60, "Maximum 60 characters"),
        unit: z.enum(PART_UNITS),
        unitCost: amountText,
        minQuantity: amountText,
        defaultVendorId: z.string(),
        compatibleAssetIds: z.array(z.string()).max(200, "At most 200 assets"),
        notes: z.string().trim().max(1000, "Maximum 1000 characters"),
    })
    // The reorder level follows the unit (no 2.5 boxes)
    .superRefine((v, ctx) => {
        const problem = AMOUNT.test(v.minQuantity) ? quantityProblem(v.minQuantity, v.unit, { allowZero: true }) : null;
        if (problem) ctx.addIssue({ code: "custom", path: ["minQuantity"], message: problem });
    });

export type PartFormValues = z.infer<typeof partFormSchema>;

// Stock dialog: one form for the 3 actions (fields not used by the action are ignored)
export const stockFormSchema = z.object({
    storeId: z.string().min(1, "Select a store"),
    toStoreId: z.string(), // transfer only
    quantity: z.string(), // checked with quantityProblem (needs the unit)
    unitCost: z.string(), // receive only
    vendorId: z.string(), // receive only
    reference: z.string().trim().max(60, "Maximum 60 characters"),
    note: z.string().trim().max(500, "Maximum 500 characters"), // adjust: the reason (required)
});
export type StockFormValues = z.infer<typeof stockFormSchema>;

// Work order → "Issue part"
export const issueFormSchema = z.object({ partId: z.string().min(1, "Select a part"), storeId: z.string().min(1, "Select a store"), quantity: z.string() });
export type IssueFormValues = z.infer<typeof issueFormSchema>;
