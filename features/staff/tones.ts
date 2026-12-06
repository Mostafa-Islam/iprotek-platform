/**
 * File: features/staff/tones.ts
 * Purpose: Badge colors for staff statuses, plus the filter bar options.
 */
import type { BadgeTone } from "@/components/ui/badge";
import { STAFF_SKILLS, type StaffStatus } from "./types";

export const STAFF_STATUS_TONE: Record<StaffStatus, BadgeTone> = {
    active: "success",
    inactive: "neutral",
};

export const STAFF_STATUS_LABEL: Record<StaffStatus, string> = {
    active: "Active",
    inactive: "Inactive",
};

// Dropdown options for the filter bar
export const STAFF_SKILL_OPTIONS = STAFF_SKILLS.map((s) => ({ label: s, value: s }));
export const STAFF_STATUS_OPTIONS = (Object.keys(STAFF_STATUS_LABEL) as StaffStatus[]).map((s) => ({ label: STAFF_STATUS_LABEL[s], value: s }));
