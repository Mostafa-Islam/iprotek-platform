/**
 * File: features/users/schema.ts
 * Purpose: Zod rules for the Add / Edit User (resident) form.
 *          Qatar rules (+974 = 8 digits, QID = 11 digits) come from config/qatar.ts.
 */
import { z } from "zod";
import { ID_TYPES, PHONE_CODES, PHONE_DIGITS, checkQatarRules } from "@/config/qatar";
import { RESIDENT_TYPES, TENANT_TYPES } from "./types";

// "" = not filled (dates are optional)
const optionalDate = z.union([z.iso.date("Pick a date"), z.literal("")]);

export const residentFormSchema = z
    .object({
        // Step 1 — type
        type: z.enum(RESIDENT_TYPES, { error: "Choose a user type" }),

        // Step 2 — unit (building and level only narrow the unit list)
        buildingId: z.string().min(1, "Select a building"),
        levelId: z.string().min(1, "Select a level"),
        unitId: z.string().min(1, "Select a unit"),

        // Step 2 — details
        name: z.string().trim().min(2, "Enter the name").max(100, "Maximum 100 characters"),
        email: z.union([z.email("Enter a valid email address"), z.literal("")]), // optional
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),
        idType: z.union([z.enum(ID_TYPES), z.literal("")]),
        idNumber: z.string().trim().max(30, "Maximum 30 characters"),
        tags: z.array(z.string()).max(10, "Maximum 10 tags"),
        appMember: z.boolean(),
        moveInDate: optionalDate,
        leaseStart: optionalDate,
        leaseEnd: optionalDate,
    })
    .superRefine((d, ctx) => {
        // Phone and ID rules shared with the admin form
        checkQatarRules(d, ctx);

        // Lease must end after it starts (only shown for tenants)
        if (TENANT_TYPES.includes(d.type) && d.leaseStart && d.leaseEnd && d.leaseEnd <= d.leaseStart) {
            ctx.addIssue({ code: "custom", path: ["leaseEnd"], message: "Must be after the lease start" });
        }
    });

export type ResidentFormValues = z.infer<typeof residentFormSchema>;

// Fields checked when pressing "Next" on step 1
export const RESIDENT_STEP1_FIELDS = ["type"] as const;
