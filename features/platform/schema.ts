/**
 * File: features/platform/schema.ts
 * Purpose: Zod rules of the Super Admin portal forms — same rules as the API (src/platform/platform.schema.ts):
 *          company (name, Arabic name, CR number, contact, phone with the Qatar rules, Qatar National Address,
 *          time zone; create also the first admin + modules), a module's subscription, and the support visit reason.
 */
import { z } from "zod";
import { FULL_REASON_MIN } from "@/config/platform";
import { PHONE_CODES, PHONE_DIGITS } from "@/config/qatar";

const optional = (max: number) => z.string().trim().max(max, `Maximum ${max} characters`);

// Profile (create and edit)
const profileSchema = z.object({
    name: z.string().trim().min(2, "Enter the company name").max(100, "Maximum 100 characters"),
    nameAr: optional(100),
    crNumber: z.union([z.string().trim().regex(/^\d{1,10}(\/\d{1,3})?$/, "Digits, optionally with a branch (e.g. 123456/1)"), z.literal("")]),
    contactName: optional(100),
    contactEmail: z.union([z.email("Enter a valid email address"), z.literal("")]),
    phoneCode: z.enum(PHONE_CODES),
    phone: z.union([z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"), z.literal("")]), // optional
    city: optional(60),
    zone: optional(10),
    street: optional(60),
    buildingNo: optional(10),
    timeZone: z.string().min(1, "Select the time zone"),
    // Create only (ignored on edit)
    adminName: z.string().trim().max(100),
    adminEmail: z.union([z.email("Enter a valid email address"), z.literal("")]),
    modules: z.array(z.string()),
});

// Qatar numbers have 8 digits (config/qatar.ts rule)
const qatarPhone = (d: { phoneCode: string; phone: string }, ctx: z.RefinementCtx) => {
    if (d.phone && d.phoneCode === "+974" && d.phone.length !== 8) ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
};

// Edit: profile only
export const companyEditSchema = profileSchema.superRefine(qatarPhone);

// Create: + the first admin (name and email required)
export const companyCreateSchema = profileSchema.superRefine((d, ctx) => {
    qatarPhone(d, ctx);
    if (d.adminName.length < 2) ctx.addIssue({ code: "custom", path: ["adminName"], message: "Enter the admin's name" });
    if (!d.adminEmail) ctx.addIssue({ code: "custom", path: ["adminEmail"], message: "Enter the admin's email (their login)" });
});

export type CompanyFormValues = z.infer<typeof profileSchema>;

// One module's subscription
export const moduleFormSchema = z
    .object({
        enabled: z.boolean(),
        startsAt: z.string(), // "" = from today
        expiresAt: z.string(), // "" = no end
        notes: optional(300),
    })
    .refine((d) => !d.startsAt || !d.expiresAt || d.expiresAt >= d.startsAt, { path: ["expiresAt"], message: "The expiry date must be on or after the start date" });
export type ModuleFormValues = z.infer<typeof moduleFormSchema>;

// Send test email (Step 41)
export const testEmailSchema = z.object({ to: z.email("Enter a valid email address") });

// Suspend: a reason
export const suspendSchema = z.object({ reason: z.string().trim().min(5, "Say why (at least 5 characters)").max(300, "Maximum 300 characters") });

// Enter company: the reason is required (≥ 10) for full access
export const enterSchema = (full: boolean) =>
    z.object({
        reason: full
            ? z.string().trim().min(FULL_REASON_MIN, `Give a reason of at least ${FULL_REASON_MIN} characters (full access changes the company's data)`).max(300, "Maximum 300 characters")
            : z.string().trim().max(300, "Maximum 300 characters"),
    });
