/**
 * File: features/maintenance/schema.ts
 * Purpose: Zod rules for the Add / Edit Asset form and the Add / Edit Category form (any type).
 */
import { z } from "zod";
import { ASSET_CRITICALITIES, ASSET_STATUSES, CATEGORY_COLORS } from "./types";

// "" = not filled (dates are optional)
const optionalDate = z.union([z.iso.date("Pick a date"), z.literal("")]);
// Short optional text (brand, model…)
const optionalText = z.string().trim().max(100, "Maximum 100 characters");

export const assetFormSchema = z.object({
    // Basic
    name: z.string().trim().min(2, "Enter the asset name").max(120, "Maximum 120 characters"),
    categoryId: z.string().min(1, "Select a category"),
    status: z.enum(ASSET_STATUSES),
    criticality: z.enum(ASSET_CRITICALITIES),

    // Location: building required, level and unit optional ("" = whole building / whole level)
    buildingId: z.string().min(1, "Select a building"),
    levelId: z.string(),
    unitId: z.string(),

    // Details
    brand: optionalText,
    model: optionalText,
    serialNumber: optionalText,
    supplier: optionalText,

    // Purchase & warranty (cost typed as text: "" or an amount like 12500.50)
    purchaseDate: optionalDate,
    purchaseCost: z.union([z.literal(""), z.string().trim().regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter an amount like 12500.00")]),
    installDate: optionalDate,
    warrantyExpiry: optionalDate,

    notes: z.string().trim().max(1000, "Maximum 1000 characters"),
});

export type AssetFormValues = z.infer<typeof assetFormSchema>;

export const categoryFormSchema = z.object({
    name: z.string().trim().min(2, "Enter the category name").max(60, "Maximum 60 characters"),
    // Shown upper-case; the API upper-cases it too
    code: z.string().trim().regex(/^[A-Za-z0-9-]{2,12}$/, "Use 2–12 letters, digits or -"),
    description: z.string().trim().max(300, "Maximum 300 characters"),
    color: z.enum(CATEGORY_COLORS),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
