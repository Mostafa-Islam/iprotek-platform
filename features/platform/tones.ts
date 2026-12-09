/**
 * File: features/platform/tones.ts
 * Purpose: Badge colors and labels of the Super Admin portal (company status, admin status, visit mode).
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { SupportMode } from "@/features/auth/types";
import type { CompanyAdmin, CompanyStatus } from "./types";

export const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = { ACTIVE: "Active", INACTIVE: "Suspended" };
export const COMPANY_STATUS_TONE: Record<CompanyStatus, BadgeTone> = { ACTIVE: "success", INACTIVE: "danger" };
export const COMPANY_STATUS_OPTIONS = [
    { label: "Active", value: "ACTIVE" },
    { label: "Suspended", value: "INACTIVE" },
];

export const ADMIN_STATUS_LABEL: Record<CompanyAdmin["status"], string> = { ACTIVE: "Active", INACTIVE: "Inactive", PENDING: "Pending" };
export const ADMIN_STATUS_TONE: Record<CompanyAdmin["status"], BadgeTone> = { ACTIVE: "success", INACTIVE: "neutral", PENDING: "warning" };

export const VISIT_MODE_LABEL: Record<SupportMode, string> = { READ_ONLY: "Read-only", FULL: "Full access" };
export const VISIT_MODE_TONE: Record<SupportMode, BadgeTone> = { READ_ONLY: "indigo", FULL: "danger" };
