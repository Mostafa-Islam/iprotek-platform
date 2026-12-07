/**
 * File: features/maintenance/work-orders/schema.ts
 * Purpose: Zod rules for the Add / Edit Work Order form and the status dialog.
 *          The form schema is BUILT from the company's work-order settings
 *          (buildWorkOrderSchema): "required" fields must be filled — the same rule the API applies.
 *          Disabled fields are hidden in the form and not checked.
 */
import { z } from "zod";
import type { WorkOrderSettings } from "@/features/settings/schema";
import { WO_PRIORITIES } from "./types";

// "" = not filled
const optionalDate = z.union([z.iso.date("Pick a date"), z.literal("")]);

const baseSchema = z.object({
    title: z.string().trim().min(3, "Enter a title (at least 3 characters)").max(150, "Maximum 150 characters"),
    description: z.string().trim().max(4000, "Maximum 4000 characters"),
    categoryId: z.string(),
    priority: z.union([z.enum(WO_PRIORITIES), z.literal("")]),
    // Where (building required)
    buildingId: z.string().min(1, "Select a building"),
    levelId: z.string(),
    unitId: z.string(),
    assetId: z.string(),
    dueDate: optionalDate,
    // Requester: a resident of the building, or a typed name (UI switch)
    requesterType: z.enum(["resident", "name"]),
    requesterResidentId: z.string(),
    requesterName: z.string().trim().max(100, "Maximum 100 characters"),
    assigneeIds: z.array(z.string()).max(20, "At most 20 assignees"),
    vendorId: z.string(), // external contractor (setting "vendor")
});

export type WorkOrderFormValues = z.infer<typeof baseSchema>;

// Settings field → form field it checks (requester depends on the switch)
const REQUIRED_CHECKS: { key: keyof WorkOrderSettings["fields"]; field: keyof WorkOrderFormValues; message: string }[] = [
    { key: "description", field: "description", message: "Description is required" },
    { key: "category", field: "categoryId", message: "Category is required" },
    { key: "priority", field: "priority", message: "Priority is required" },
    { key: "asset", field: "assetId", message: "Asset is required" },
    { key: "dueDate", field: "dueDate", message: "Due date is required" },
    { key: "vendor", field: "vendorId", message: "Vendor is required" },
];

// The form schema for this company's settings
export function buildWorkOrderSchema(settings: WorkOrderSettings) {
    return baseSchema.superRefine((v, ctx) => {
        for (const c of REQUIRED_CHECKS) {
            if (settings.fields[c.key] === "required" && !v[c.field]) ctx.addIssue({ code: "custom", path: [c.field], message: c.message });
        }
        if (settings.fields.requester === "required") {
            if (v.requesterType === "resident" && !v.requesterResidentId) ctx.addIssue({ code: "custom", path: ["requesterResidentId"], message: "Select the requester" });
            if (v.requesterType === "name" && !v.requesterName) ctx.addIssue({ code: "custom", path: ["requesterName"], message: "Type the requester's name" });
        }
    });
}

// Status dialog (notes / labor / signature); which ones are needed depends on the move + settings
export const statusDialogSchema = z.object({
    notes: z.string().trim().max(2000, "Maximum 2000 characters"),
    laborHours: z.union([z.literal(""), z.string().regex(/^\d{1,4}(\.\d{1,2})?$/, "Hours like 2.5")]),
    laborCost: z.union([z.literal(""), z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, "Amount like 150.00")]),
    signatureName: z.string().trim().max(100, "Maximum 100 characters"),
});
export type StatusDialogValues = z.infer<typeof statusDialogSchema>;
