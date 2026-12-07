/**
 * File: features/maintenance/vendors/schema.ts
 * Purpose: Zod rules for the Add / Edit Vendor form — same rules as the API (vendor.schema.ts):
 *          +974 phone = 8 digits, CR number = digits (optionally "/branch").
 */
import { z } from "zod";
import { PHONE_CODES, PHONE_DIGITS } from "@/config/qatar";

export const vendorFormSchema = z
    .object({
        name: z.string().trim().min(2, "Enter the vendor name").max(100, "Maximum 100 characters"),
        contactPerson: z.string().trim().max(100, "Maximum 100 characters"),
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),
        email: z.union([z.email("Enter a valid email address"), z.literal("")]), // optional
        crNumber: z.union([z.string().trim().regex(/^\d{1,10}(\/\d{1,3})?$/, "Digits, optionally with a branch (e.g. 123456/1)"), z.literal("")]),
        serviceIds: z.array(z.string()).max(30, "At most 30 services"),
        address: z.string().trim().max(300, "Maximum 300 characters"),
        notes: z.string().trim().max(1000, "Maximum 1000 characters"),
    })
    // Qatar numbers have 8 digits (config/qatar.ts rule)
    .superRefine((d, ctx) => {
        if (d.phoneCode === "+974" && d.phone.length !== 8) ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
    });

export type VendorFormValues = z.infer<typeof vendorFormSchema>;
