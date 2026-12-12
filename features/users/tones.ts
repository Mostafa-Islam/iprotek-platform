/**
 * File: features/users/tones.ts
 * Purpose: Badge colors for resident types and statuses, plus the same lists as filter options.
 *          Step 34: document expiry badges (state from the API).
 */
import type { BadgeTone } from "@/components/ui/badge";
import { RESIDENT_TYPE_INFO, RESIDENT_TYPES, type ExpiryState, type ResidentStatus, type ResidentType } from "./types";

// Primary holders get strong colors, members lighter ones
export const RESIDENT_TYPE_TONE: Record<ResidentType, BadgeTone> = {
    owner: "primary",
    member: "indigo",
    master_tenant: "purple",
    tenant_member: "teal",
};

export const RESIDENT_STATUS_TONE: Record<ResidentStatus, BadgeTone> = {
    active: "success",
    pending: "warning",
    inactive: "neutral",
};

export const RESIDENT_STATUS_LABEL: Record<ResidentStatus, string> = {
    active: "Active",
    pending: "Pending",
    inactive: "Inactive",
};

// Dropdown options for the filter bar
export const RESIDENT_TYPE_OPTIONS = RESIDENT_TYPES.map((t) => ({ label: RESIDENT_TYPE_INFO[t].label, value: t }));
export const RESIDENT_STATUS_OPTIONS = (Object.keys(RESIDENT_STATUS_LABEL) as ResidentStatus[]).map((s) => ({ label: RESIDENT_STATUS_LABEL[s], value: s }));

// ---------- Document expiry (expired = danger, expiring soon = warning, valid = success) ----------

export const EXPIRY_TONE: Record<ExpiryState, BadgeTone> = {
    expired: "danger",
    soon: "warning",
    ok: "success",
    none: "neutral",
};

// Short expiry text: "Expired 5 days ago" / "Expires today" / "Expires in 12 days" / "Valid" ("" = no expiry rule)
export function expiryText(state: ExpiryState, days: number | null): string {
    if (state === "none" || days === null) return "";
    if (state === "expired") return days === -1 ? "Expired yesterday" : `Expired ${-days} days ago`;
    if (days === 0) return "Expires today";
    if (state === "soon") return `Expires in ${days} day${days === 1 ? "" : "s"}`;
    return "Valid";
}
