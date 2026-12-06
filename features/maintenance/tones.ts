/**
 * File: features/maintenance/tones.ts
 * Purpose: Labels and badge colors for asset status, criticality and warranty,
 *          plus the same lists as filter / form options.
 */
import type { BadgeTone } from "@/components/ui/badge";
import { ASSET_CRITICALITIES, ASSET_STATUSES, CATEGORY_COLORS, type AssetCriticality, type AssetStatus } from "./types";

export const ASSET_STATUS_LABEL: Record<AssetStatus, string> = {
    ACTIVE: "Active",
    UNDER_MAINTENANCE: "Under Maintenance",
    OUT_OF_SERVICE: "Out of Service",
    DISPOSED: "Disposed",
};

export const ASSET_STATUS_TONE: Record<AssetStatus, BadgeTone> = {
    ACTIVE: "success",
    UNDER_MAINTENANCE: "warning",
    OUT_OF_SERVICE: "danger",
    DISPOSED: "neutral",
};

export const CRITICALITY_LABEL: Record<AssetCriticality, string> = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    CRITICAL: "Critical",
};

export const CRITICALITY_TONE: Record<AssetCriticality, BadgeTone> = {
    LOW: "neutral",
    MEDIUM: "primary",
    HIGH: "warning",
    CRITICAL: "danger",
};

// Warranty ending within this many days counts as "expiring soon"
export const WARRANTY_SOON_DAYS = 30;

// none = no warranty date, expired, soon (≤ 30 days), ok
export function warrantyState(days?: number): "none" | "expired" | "soon" | "ok" {
    if (days === undefined) return "none";
    if (days < 0) return "expired";
    return days <= WARRANTY_SOON_DAYS ? "soon" : "ok";
}

// Dropdown options (filters and forms)
export const ASSET_STATUS_OPTIONS = ASSET_STATUSES.map((s) => ({ label: ASSET_STATUS_LABEL[s], value: s }));
export const CRITICALITY_OPTIONS = ASSET_CRITICALITIES.map((c) => ({ label: CRITICALITY_LABEL[c], value: c }));
export const CATEGORY_COLOR_OPTIONS = CATEGORY_COLORS.map((c) => ({ label: c[0].toUpperCase() + c.slice(1), value: c }));
