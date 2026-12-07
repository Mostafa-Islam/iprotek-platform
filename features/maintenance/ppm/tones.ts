/**
 * File: features/maintenance/ppm/tones.ts
 * Purpose: Labels and badge colors for PPM plans (status incl. the computed "Ended"), frequency presets
 *          for the form, and filter options.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { FrequencyUnit, PpmPlan } from "./types";

// Shown status: Active / Paused, or Ended once the end date has passed
export type PpmShownStatus = "ACTIVE" | "PAUSED" | "ENDED";
export const shownStatus = (p: Pick<PpmPlan, "status" | "ended">): PpmShownStatus => (p.ended ? "ENDED" : p.status);

export const PPM_STATUS_LABEL: Record<PpmShownStatus, string> = { ACTIVE: "Active", PAUSED: "Paused", ENDED: "Ended" };
export const PPM_STATUS_TONE: Record<PpmShownStatus, BadgeTone> = { ACTIVE: "success", PAUSED: "warning", ENDED: "neutral" };

// Frequency presets of the form; "custom" = every N days / weeks / months
export const FREQUENCY_PRESETS = [
    { value: "daily", label: "Daily", unit: "DAY", interval: 1 },
    { value: "weekly", label: "Weekly", unit: "WEEK", interval: 1 },
    { value: "monthly", label: "Monthly", unit: "MONTH", interval: 1 },
    { value: "quarterly", label: "Quarterly", unit: "MONTH", interval: 3 },
    { value: "yearly", label: "Yearly", unit: "YEAR", interval: 1 },
] as const satisfies readonly { value: string; label: string; unit: FrequencyUnit; interval: number }[];
export type FrequencyPreset = (typeof FREQUENCY_PRESETS)[number]["value"] | "custom";

// Units for "custom" (years only through the Yearly preset)
export const CUSTOM_UNITS: { value: Exclude<FrequencyUnit, "YEAR">; label: string }[] = [
    { value: "DAY", label: "days" },
    { value: "WEEK", label: "weeks" },
    { value: "MONTH", label: "months" },
];

// Unit + interval → the preset that matches, or "custom"
export function presetOf(unit: FrequencyUnit, interval: number): FrequencyPreset {
    return FREQUENCY_PRESETS.find((p) => p.unit === unit && p.interval === interval)?.value ?? "custom";
}

// Filter options of the list
export const FREQUENCY_FILTER_OPTIONS = [
    { value: "DAY", label: "Daily / every N days" },
    { value: "WEEK", label: "Weekly / every N weeks" },
    { value: "MONTH", label: "Monthly / quarterly" },
    { value: "YEAR", label: "Yearly" },
];
export const PPM_STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "PAUSED", label: "Paused" },
    { value: "ENDED", label: "Ended" },
];

// 90 → "1 h 30 min"
export function formatMinutes(minutes?: number): string | undefined {
    if (!minutes) return undefined;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}
