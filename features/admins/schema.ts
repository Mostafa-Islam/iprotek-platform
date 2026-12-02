/**
 * File: features/admins/schema.ts
 * Purpose: Zod validation rules for the Add / Edit Admin form.
 */
import { z } from "zod";
import { ID_TYPES } from "./types";

// Country codes for the phone field (Qatar first, then GCC and common expat countries)
export const PHONE_CODES = ["+974", "+971", "+966", "+965", "+973", "+968", "+20", "+91", "+63", "+92", "+94", "+977"] as const;

export const adminFormSchema = z
    .object({
        // Admin information
        name: z.string().trim().min(2, "Enter the admin's name").max(100, "Maximum 100 characters"),
        jobTitle: z.string().trim().max(100, "Maximum 100 characters"),
        idType: z.union([z.enum(ID_TYPES), z.literal("")]), // "" = not chosen (optional)
        idNumber: z.string().trim().max(30, "Maximum 30 characters"),
        email: z.email("Enter a valid email address"),
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(/^\d{7,12}$/, "Digits only, 7–12 numbers"),

        // Access
        roleId: z.string().min(1, "Select a role"),
        buildingIds: z.array(z.string()),
        tags: z.array(z.string()).max(10, "Maximum 10 tags"),

        // Activation
        sendActivation: z.boolean(),
    })
    .superRefine((d, ctx) => {
        // Qatar mobile numbers have 8 digits
        if (d.phoneCode === "+974" && d.phone.length !== 8) {
            ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
        }
        // QID is 11 digits
        if (d.idType === "QID" && !/^\d{11}$/.test(d.idNumber)) {
            ctx.addIssue({ code: "custom", path: ["idNumber"], message: "QID must be 11 digits" });
        }
        // ID number without a type (or the other way round) is incomplete
        if (d.idType && !d.idNumber) ctx.addIssue({ code: "custom", path: ["idNumber"], message: "Enter the ID number" });
        if (!d.idType && d.idNumber) ctx.addIssue({ code: "custom", path: ["idType"], message: "Select the ID type" });
    });

export type AdminFormValues = z.infer<typeof adminFormSchema>;