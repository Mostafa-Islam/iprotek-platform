/**
 * File: features/admins/schema.ts
 * Purpose: Zod validation rules for the Add / Edit Admin form.
 */
import { z } from "zod";
import { ID_TYPES, PHONE_CODES, PHONE_DIGITS, checkQatarRules } from "@/config/qatar";

export const adminFormSchema = z
    .object({
        // Admin information
        name: z.string().trim().min(2, "Enter the admin's name").max(100, "Maximum 100 characters"),
        jobTitle: z.string().trim().max(100, "Maximum 100 characters"),
        idType: z.union([z.enum(ID_TYPES), z.literal("")]), // "" = not chosen (optional)
        idNumber: z.string().trim().max(30, "Maximum 30 characters"),
        email: z.email("Enter a valid email address"),
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),

        // Access
        roleId: z.string().min(1, "Select a role"),
        buildingIds: z.array(z.string()),
        tags: z.array(z.string()).max(10, "Maximum 10 tags"),

        // Activation
        sendActivation: z.boolean(),
    })
    // Qatar rules: +974 = 8 digits, QID = 11 digits, ID type + number together
    .superRefine(checkQatarRules);

export type AdminFormValues = z.infer<typeof adminFormSchema>;