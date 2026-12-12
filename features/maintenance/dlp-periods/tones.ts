/**
 * File: features/maintenance/dlp-periods/tones.ts
 * Purpose: Labels and badge colors of a DLP period's state (the state itself comes from the API), and the
 *          "days left" text: "45 days left" / "Ends today" / "Ended 3 days ago".
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { DlpPeriod, DlpState } from "./types";

export const DLP_STATE_LABEL: Record<DlpState, string> = {
    upcoming: "Not started",
    active: "Active",
    ending: "Ending soon",
    ended: "Ended — close it",
    closed: "Closed",
};

// Meaning colours: ending = warning, ended but not closed = danger, closed = calm
export const DLP_STATE_TONE: Record<DlpState, BadgeTone> = {
    upcoming: "indigo",
    active: "success",
    ending: "warning",
    ended: "danger",
    closed: "neutral",
};

export const DLP_STATE_OPTIONS = (Object.keys(DLP_STATE_LABEL) as DlpState[]).map((s) => ({ value: s, label: DLP_STATE_LABEL[s] }));

// "45 days left" / "Ends today" / "Ended 3 days ago" / "" (closed)
export function daysLeftText(p: Pick<DlpPeriod, "daysLeft" | "status">): string {
    if (p.status === "CLOSED" || p.daysLeft === null) return "";
    if (p.daysLeft > 1) return `${p.daysLeft} days left`;
    if (p.daysLeft === 1) return "1 day left";
    if (p.daysLeft === 0) return "Ends today";
    return `Ended ${-p.daysLeft} day(s) ago`;
}

// "Whole building" / "Levels 01, 02 · 3 units"
export function coverageText(p: Pick<DlpPeriod, "wholeBuilding" | "levels" | "units">): string {
    if (p.wholeBuilding) return "Whole building";
    const parts = [p.levels.length ? `Level${p.levels.length > 1 ? "s" : ""} ${p.levels.map((l) => l.code).join(", ")}` : "", p.units.length ? `${p.units.length} unit(s)` : ""];
    return parts.filter(Boolean).join(" · ");
}
