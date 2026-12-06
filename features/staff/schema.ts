/**
 * File: features/staff/schema.ts
 * Purpose: Zod rules for the Add / Edit Staff form.
 *          Qatar rules (+974 = 8 digits, QID = 11 digits) come from config/qatar.ts.
 */
import { z } from "zod";
import { ID_TYPES, PHONE_CODES, PHONE_DIGITS, checkQatarRules } from "@/config/qatar";
import { STAFF_SKILLS } from "./types";

export const staffFormSchema = z
    .object({
        name: z.string().trim().min(2, "Enter the name").max(100, "Maximum 100 characters"),
        jobTitle: z.string().trim().min(2, "Enter the job title").max(60, "Maximum 60 characters"),
        department: z.string().min(1, "Select a department"),
        email: z.union([z.email("Enter a valid email address"), z.literal("")]), // optional
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),
        idType: z.union([z.enum(ID_TYPES), z.literal("")]),
        idNumber: z.string().trim().max(30, "Maximum 30 characters"),
        skills: z.array(z.enum(STAFF_SKILLS)),
        buildingIds: z.array(z.string()), // where they work (may be empty)
    })
    // Phone and ID rules shared with the admin and user forms
    .superRefine(checkQatarRules);

export type StaffFormValues = z.infer<typeof staffFormSchema>;
