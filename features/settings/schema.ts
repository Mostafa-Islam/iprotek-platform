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
    // Agents' commission (Step 40)
    commissionBasis: z.enum(["PERCENT_OF_ANNUAL_RENT", "MONTHS_OF_RENT"]),
    commissionValue: z.number("Enter a value").min(0, "0 or more").max(100, "At most 100").multipleOf(0.01, "At most 2 decimals"),
    commissionPayer: z.enum(["OWNER", "TENANT", "COMPANY"]),
    commissionOnRenewal: z.boolean(),
    commissionFourEyes: z.boolean(), // who activated the lease can't approve its commission
});
export type LeasingSettings = z.infer<typeof leasingSettingsSchema>;

// ---------- "rent" (Step 39, module "leasing") — same limits as the API ----------

export const rentSettingsSchema = z.object({
    graceDays: z.int("Whole days").min(0, "0 or more").max(30, "At most 30 days"),
    bouncedChequeFee: z.number("Enter an amount").min(0, "0 or more").max(100_000, "Too large").multipleOf(0.01, "At most 2 decimals"),
    refundFourEyes: z.boolean(), // who asks for a deposit refund can't approve it
    // Facility block for overdue rent (Step 40)
    restrictOnArrears: z.boolean(),
    restrictAfterDays: z.int("Whole days").min(0, "0 or more").max(365, "At most 365 days"),
    restrictMinAmount: z.number("Enter an amount").min(0, "0 or more").max(1_000_000, "Too large").multipleOf(0.01, "At most 2 decimals"),
});
export type RentSettings = z.infer<typeof rentSettingsSchema>;

// ---------- "email" + "leasing-emails" (Step 41) — same limits as the API ----------

export const emailSettingsSchema = z.object({
    senderName: z.string().trim().max(80, "Maximum 80 characters").regex(/^[^<>"\r\n]*$/, "Without < > or quotes"), // "" = the company's display name
    replyTo: z.union([z.literal(""), z.email("Enter a valid email address")], "Enter a valid email address"),
});
export type EmailSettings = z.infer<typeof emailSettingsSchema>;

const reminderDays = z.int("Whole days").min(1, "At least 1 day").max(60, "At most 60 days");

export const leasingEmailsSchema = z
    .object({
        ownerReport: z.boolean(),
        ownerReportDay: z.int("Whole number").min(1, "From 1").max(28, "Up to 28"),
        rentNotices: z.boolean(),
        reminder1Days: reminderDays, // after the rent became overdue
        reminder2Days: reminderDays,
    })
    .refine((s) => s.reminder2Days > s.reminder1Days, { message: "The second reminder comes after the first one", path: ["reminder2Days"] });
export type LeasingEmails = z.infer<typeof leasingEmailsSchema>;

// ---------- "communication-emails" (Step 42, module "communication") ----------

export const communicationEmailsSchema = z.object({ newsletters: z.boolean(), eventCancellations: z.boolean() });
export type CommunicationEmails = z.infer<typeof communicationEmailsSchema>;

// ---------- "ratings" (core), "services" + "inspections" (module "services") — Step 43, same limits as the API ----------

export const ratingsSettingsSchema = z.object({
    lowRatingEmail: z.boolean(),
    defaultEmail: z.union([z.literal(""), z.email("Enter a valid email address")], "Enter a valid email address"),
    buildingEmails: z.array(z.object({ buildingId: z.string().min(1, "Choose a building"), email: z.email("Enter a valid email address") })),
}).refine((s) => new Set(s.buildingEmails.map((b) => b.buildingId)).size === s.buildingEmails.length, { message: "One address per building", path: ["buildingEmails"] });
export type RatingsSettings = z.infer<typeof ratingsSettingsSchema>;

export const servicesSettingsSchema = z.object({ blockOnArrears: z.boolean() });
export type ServicesSettings = z.infer<typeof servicesSettingsSchema>;

export type InspectionsSettings = { emailSignedForm: boolean; rooms: { name: string; items: string[] }[]; keys: string[] };

// The form types the lists as text, one per line
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const noRepeat = (names: string[]) => new Set(names.map((n) => n.toLowerCase())).size === names.length;

export const inspectionsFormSchema = z.object({
    emailSignedForm: z.boolean(),
    rooms: z
        .array(
            z.object({
                name: z.string().trim().min(1, "Type the room").max(60, "Maximum 60 characters"),
                items: z
                    .string()
                    .refine((t) => lines(t).length > 0, "Add at least one item")
                    .refine((t) => lines(t).length <= 30, "At most 30 items")
                    .refine((t) => lines(t).every((l) => l.length <= 100), "At most 100 characters per item")
                    .refine((t) => noRepeat(lines(t)), "An item is there twice"),
            }),
        )
        .min(1, "Add at least one room")
        .max(30, "At most 30 rooms")
        .refine((r) => noRepeat(r.map((x) => x.name.trim())), "A room is there twice"),
    keys: z
        .string()
        .refine((t) => lines(t).length <= 20, "At most 20 keys")
        .refine((t) => lines(t).every((l) => l.length <= 60), "At most 60 characters per line")
        .refine((t) => noRepeat(lines(t)), "A key is there twice"),
});
export type InspectionsFormValues = z.infer<typeof inspectionsFormSchema>;
export const toInspectionsForm = (s: InspectionsSettings): InspectionsFormValues => ({ emailSignedForm: s.emailSignedForm, rooms: s.rooms.map((r) => ({ name: r.name, items: r.items.join("\n") })), keys: s.keys.join("\n") });
export const toInspectionsSettings = (v: InspectionsFormValues): InspectionsSettings => ({ emailSignedForm: v.emailSignedForm, rooms: v.rooms.map((r) => ({ name: r.name.trim(), items: lines(r.items) })), keys: lines(v.keys) });

// Key → value type (used by data.ts / actions.ts)
// ---------- "notifications" (core), "assistant", "whatsapp" — Step 44, same limits as the API ----------

export const notificationsSettingsSchema = z.object({ emails: z.boolean(), eventReminderHours: z.int("Whole number").min(1, "At least 1").max(72, "At most 72") });
export type NotificationsSettings = z.infer<typeof notificationsSettingsSchema>;

export const ASSISTANT_MODELS = [
    { value: "claude-haiku-5-5", label: "Claude Haiku 5.5 (default)" },
    { value: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
    { value: "claude-opus-5-5", label: "Claude Opus 5.5" },
] as const;

export const assistantSettingsSchema = z.object({
    enabled: z.boolean(),
    provider: z.enum(["anthropic", "fake"]),
    model: z.enum(["claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5"]),
    dailyLimit: z.int("Whole number").min(1, "At least 1").max(200, "At most 200"),
    tone: z.string().trim().max(2000, "Maximum 2000 characters"),
    showAmounts: z.boolean(),
});
export type AssistantSettings = z.infer<typeof assistantSettingsSchema>;

const templateName = z.string().trim().regex(/^[a-z0-9_]*$/, "Small letters, numbers and _ only");
export const whatsappSettingsSchema = z.object({
    enabled: z.boolean(),
    provider: z.enum(["meta", "fake"]),
    phoneNumberId: z.string().trim().max(50).regex(/^\d*$/, "Digits only"),
    displayNumber: z.string().trim().max(30, "Maximum 30 characters"),
    notifications: z.boolean(),
    templates: z.object({ approved: templateName, converted: templateName, done: templateName, rejected: templateName }),
    templateLanguage: z.string().trim().min(2, "e.g. en").max(10),
});
export type WhatsAppSettings = z.infer<typeof whatsappSettingsSchema>;

export type SettingValues = { general: GeneralSettings; "work-orders": WorkOrderSettings; defects: DefectSettings; leasing: LeasingSettings; rent: RentSettings; email: EmailSettings; "leasing-emails": LeasingEmails; "communication-emails": CommunicationEmails; ratings: RatingsSettings; services: ServicesSettings; inspections: InspectionsSettings; notifications: NotificationsSettings; assistant: AssistantSettings; whatsapp: WhatsAppSettings };
