/**
 * File: features/settings/types.ts
 * Purpose: Option lists and labels for the company settings pages (core).
 *          The setting value types come from schema.ts (same rules as the API registry:
 *          src/settings/settings.registry.ts).
 */

// Keys that exist on the API (GET / PUT /settings/:key)
export type SettingKey = "general" | "work-orders" | "defects" | "leasing" | "rent" | "email" | "leasing-emails" | "communication-emails" | "ratings" | "services" | "inspections" | "notifications" | "assistant" | "whatsapp";

// What GET /settings/:key returns
export type SettingResult<T> = {
    value: T;                     // defaults + what the company saved
    updatedAt: string | null;     // null = never saved (all defaults)
    updatedByName: string | null;
};

// Keys of external services (GET /secrets/:module, Step 44): never the value. needs-reentry = the server's encryption key changed
export type SecretStatus = "set" | "not-set" | "needs-reentry";
export type SecretInfo = { name: string; label: string; status: SecretStatus; updatedAt: string | null; updatedByName: string | null };

// ---------- "general" ----------

export const CURRENCIES = ["QAR", "SAR", "AED", "KWD", "BHD", "OMR", "USD", "EUR"] as const;
export const DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD", "DD MMM YYYY"] as const;
export const WEEK_STARTS = ["Sunday", "Monday", "Saturday"] as const;

// Time zones offered in the form (Qatar first, then GCC and common expat countries); the API accepts any IANA zone
export const TIMEZONES = [
    "Asia/Qatar", "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Bahrain", "Asia/Muscat",
    "Africa/Cairo", "Asia/Kolkata", "Asia/Karachi", "Asia/Manila", "Europe/London", "UTC",
] as const;

// ---------- "work-orders" ----------

// How a field shows on the work-order form
export const REQUIREMENTS = ["required", "optional", "disabled"] as const;
export type FieldRequirement = (typeof REQUIREMENTS)[number];

// Work-order form fields (same keys as the API), with labels
export const WORK_ORDER_FIELDS = [
    { key: "description", label: "Description", hint: "Can't be disabled" },
    { key: "image", label: "Image" },
    { key: "category", label: "Category" },
    { key: "priority", label: "Priority" },
    { key: "asset", label: "Asset" },
    { key: "dueDate", label: "Due Date" },
    { key: "tasks", label: "Tasks / Checklist" },
    { key: "vendor", label: "Vendor" },
    { key: "requester", label: "Requester" },
    { key: "files", label: "Files" },
] as const;
export type WorkOrderFieldKey = (typeof WORK_ORDER_FIELDS)[number]["key"];

// On / off options (notifyDueBefore has its own row with a "days" input)
export const WORK_ORDER_TOGGLES = [
    { key: "autoAssignCreator", label: "Assign the creator automatically", description: "Whoever creates a work order is added as an assignee" },
    { key: "autoAssignRequestApprover", label: "Assign the request approver", description: "Whoever approves a work request is assigned to the new work order" },
    { key: "autoStartTimer", label: "Start the labor timer automatically", description: "The timer starts when the work order goes In Progress" },
    { key: "notifyRequesterOnUpdates", label: "Notify the requester of updates", description: "Status changes and comments are sent to the requester" },
    { key: "notifyOnClosedUpdates", label: "Keep notifying after closing", description: "Send notifications for updates on closed work orders" },
    { key: "includeLaborCosts", label: "Include labor costs", description: "Labor time × hourly rate is added to the work-order cost" },
    { key: "notifyRequesterOnComplete", label: "Notify the requester on completion", description: "The requester gets a message when the work is done" },
    { key: "requireSignatureOnClose", label: "Require a signature to close", description: "The technician must collect a signature before closing" },
    { key: "requireAfterPhotoOnComplete", label: "Require an after photo to complete", description: "A work order can be completed only with at least one After photo" },
] as const;
export type WorkOrderToggleKey = (typeof WORK_ORDER_TOGGLES)[number]["key"];
