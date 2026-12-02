/**
 * File: features/roles/schema.ts
 * Purpose: Zod validation rules for the Add / Edit Role form.
 */
import { z } from "zod";

export const roleFormSchema = z.object({
    // Step 1 — Role details
    name: z.string().trim().min(2, "Enter the role name").max(100, "Maximum 100 characters"),
    description: z.string().trim().min(1, "Enter a description").max(1000, "Maximum 1000 characters"),
    enabled: z.boolean(),
    scope: z.enum(["all", "assigned", "own"]),

    // Step 2 — Permissions ("<feature>.<action>" strings)
    permissions: z.array(z.string()).min(1, "Select at least one permission"),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;

// Fields checked when pressing "Next" on step 1
export const ROLE_STEP1_FIELDS = ["name", "description", "enabled", "scope"] as const;