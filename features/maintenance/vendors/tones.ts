/**
 * File: features/maintenance/vendors/tones.ts
 * Purpose: Badge colors and labels for vendor statuses, plus the filter options.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { VendorStatus } from "./types";

export const VENDOR_STATUS_TONE: Record<VendorStatus, BadgeTone> = { ACTIVE: "success", INACTIVE: "neutral" };
export const VENDOR_STATUS_LABEL: Record<VendorStatus, string> = { ACTIVE: "Active", INACTIVE: "Inactive" };

// Dropdown options for the filter bar
export const VENDOR_STATUS_OPTIONS = (Object.keys(VENDOR_STATUS_LABEL) as VendorStatus[]).map((s) => ({ label: VENDOR_STATUS_LABEL[s], value: s }));
