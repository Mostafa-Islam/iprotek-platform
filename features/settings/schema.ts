/**
 * File: features/settings/schema.ts
 * Purpose: Zod rules per setting key — the same rules as the API registry
 *          (src/settings/settings.registry.ts); keep both in step when a key changes.
 */
import { z } from "zod";
import { CURRENCIES, DATE_FORMATS, REQUIREMENTS, WEEK_STARTS } from "./types";

// ---------- "general" ----------
export const generalSettingsSchema = z.object({
    companyDisplayName: z.string().trim().max(100, "Maximum 100 characters"), // "" = the company name
    timezone: z.string().min(1, "Select a time zone"),
    currency: z.enum(CURRENCIES),
    dateFormat: z.enum(DATE_FORMATS),
    weekStart: z.enum(WEEK_STARTS),
});
export type GeneralSettings = z.infer<typeof generalSettingsSchema>;

// ---------- "work-orders" ----------
const requirement = z.enum(REQUIREMENTS);

export const workOrderSettingsSchema = z.object({
    fields: z.object({
        // A work order always needs a description → it can't be disabled
        description: z.enum(["required", "optional"], { error: "The description can't be disabled" }),
        image: requirement,
        category: requirement,
        priority: requirement,
        asset: requirement,
        dueDate: requirement,
        tasks: requirement,
        vendor: requirement,
        requester: requirement,
        files: requirement,
    }),
    autoAssignCreator: z.boolean(),
    autoAssignRequestApprover: z.boolean(),
    autoStartTimer: z.boolean(),
    notifyRequesterOnUpdates: z.boolean(),
    notifyOnClosedUpdates: z.boolean(),
    notifyDueBefore: z.object({
        enabled: z.boolean(),
        days: z.number({ error: "Enter a number of days" }).int("Whole days only").min(1, "At least 1 day").max(30, "At most 30 days"),
    }),
    includeLaborCosts: z.boolean(),
    notifyRequesterOnComplete: z.boolean(),
    requireSignatureOnClose: z.boolean(),
    requireAfterPhotoOnComplete: z.boolean(), // Step 29 (same as the API registry)
});
export type WorkOrderSettings = z.infer<typeof workOrderSettingsSchema>;

// ---------- "defects" (Step 36, DLP tracking) ----------

// Fix-by days per severity (counted from the day a defect is sent), same limits as the API
const days = z.int("Whole days").min(1, "At least 1 day").max(365, "At most 365 days");

export const defectSettingsSchema = z.object({
    targetDays: z.object({ LOW: days, MEDIUM: days, HIGH: days, CRITICAL: days }),
    defaultDlpMonths: z.int("Whole months").min(1, "At least 1 month").max(120, "At most 120 months"), // end date = handover + N months
    requireInspectionBeforeRectified: z.boolean(),
});
export type DefectSettings = z.infer<typeof defectSettingsSchema>;

// ---------- "leasing" (Step 38, Leasing & Contracts) ----------

// Which offers need an approver: every offer, only below the asking rent (or with free months), or none
export const OFFER_APPROVAL_MODES = ["ALWAYS", "BELOW_ASKING", "NEVER"] as const;

export const leasingSettingsSchema = z.object({
    offerApproval: z.enum(OFFER_APPROVAL_MODES),
    fourEyes: z.boolean(), // the person who submitted an offer can't approve it
    defaultTermMonths: z.int("Whole months").min(1, "At least 1 month").max(120, "At most 120 months"),
    defaultNoticeMonths: z.int("Whole months").min(0, "0 or more").max(12, "At most 12 months"),
    defaultDepositMonths: z.number("Enter a number").min(0, "0 or more").max(12, "At most 12 months"),
    defaultChequeCount: z.int("Whole number").min(1, "At least 1").max(60, "At most 60"),
    requireRegistrationToActivate: z.boolean(),
    offerValidDays: z.int("Whole days").min(1, "At least 1 day").max(90, "At most 90 days"),
});
export type LeasingSettings = z.infer<typeof leasingSettingsSchema>;

// ---------- "rent" (Step 39, module "leasing") — same limits as the API ----------

export const rentSettingsSchema = z.object({
    graceDays: z.int("Whole days").min(0, "0 or more").max(30, "At most 30 days"),
    bouncedChequeFee: z.number("Enter an amount").min(0, "0 or more").max(100_000, "Too large").multipleOf(0.01, "At most 2 decimals"),
    refundFourEyes: z.boolean(), // who asks for a deposit refund can't approve it
});
export type RentSettings = z.infer<typeof rentSettingsSchema>;

// Key → value type (used by data.ts / actions.ts)
export type SettingValues = { general: GeneralSettings; "work-orders": WorkOrderSettings; defects: DefectSettings; leasing: LeasingSettings; rent: RentSettings };
