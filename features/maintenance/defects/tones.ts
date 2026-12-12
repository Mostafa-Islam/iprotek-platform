/**
 * File: features/maintenance/defects/tones.ts
 * Purpose: Labels, badge colors and filter options for defect statuses, severities, sources and eligibility,
 *          + what each status means for a resident who follows their converted request.
 */
import type { BadgeTone } from "@/components/ui/badge";
import { DEFECT_SEVERITIES, DEFECT_SOURCES, DEFECT_STATUSES, type Defect, type DefectPhotoKind, type DefectSeverity, type DefectSource, type DefectStatus } from "./types";

export const DEFECT_STATUS_LABEL: Record<DefectStatus, string> = {
    REPORTED: "Reported",
    ELIGIBLE: "Eligible",
    NOT_ELIGIBLE: "Not eligible",
    SENT: "Sent to contractor",
    INSPECTED: "Inspected",
    RECTIFIED: "Rectified",
    REOPENED: "Reopened",
    CLOSED: "Closed",
    CONVERTED: "Converted to work order",
    CANCELLED: "Cancelled",
};

export const DEFECT_STATUS_TONE: Record<DefectStatus, BadgeTone> = {
    REPORTED: "primary",
    ELIGIBLE: "teal",
    NOT_ELIGIBLE: "neutral",
    SENT: "indigo",
    INSPECTED: "purple",
    RECTIFIED: "warning",
    REOPENED: "danger",
    CLOSED: "success",
    CONVERTED: "teal",
    CANCELLED: "neutral",
};

export const DEFECT_STATUS_OPTIONS = DEFECT_STATUSES.map((s) => ({ value: s, label: DEFECT_STATUS_LABEL[s] }));

// What a resident sees on their converted request (no contractor, notes or eligibility details)
export const DEFECT_STATUS_HELP: Record<DefectStatus, string> = {
    REPORTED: "Recorded as a building defect — being checked.",
    ELIGIBLE: "Covered by the building's warranty — the contractor will be asked to fix it.",
    NOT_ELIGIBLE: "Not covered by the warranty — our team will arrange the repair.",
    SENT: "The contractor has been asked to fix it.",
    INSPECTED: "Inspected with the contractor — the repair is planned.",
    RECTIFIED: "The contractor says it is fixed — we are checking the work.",
    REOPENED: "The repair wasn't good enough — sent back to the contractor.",
    CLOSED: "Fixed and checked.",
    CONVERTED: "Our maintenance team is fixing it.",
    CANCELLED: "No repair is needed.",
};

export const SEVERITY_LABEL: Record<DefectSeverity, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", CRITICAL: "Critical" };
export const SEVERITY_TONE: Record<DefectSeverity, BadgeTone> = { LOW: "neutral", MEDIUM: "primary", HIGH: "warning", CRITICAL: "danger" };
export const SEVERITY_HINT: Record<DefectSeverity, string> = {
    LOW: "Cosmetic (paint, small marks)",
    MEDIUM: "Works, but needs fixing",
    HIGH: "Affects use of the unit",
    CRITICAL: "Safety, water ingress, no power / water",
};
export const SEVERITY_OPTIONS = DEFECT_SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABEL[s] }));

export const SOURCE_LABEL: Record<DefectSource, string> = { STAFF: "Staff", RESIDENT: "Resident", INSPECTION: "Inspection" };
export const SOURCE_OPTIONS = DEFECT_SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }));

export const PHOTO_KIND_LABEL: Record<DefectPhotoKind, string> = { REPORTED: "Reported", INSPECTION: "Inspection", RECTIFIED: "Rectified" };

// The eligibility column / filter: decided (eligible / not eligible) or pending
export type EligibilityKey = "eligible" | "not-eligible" | "pending";
export const ELIGIBILITY_LABEL: Record<EligibilityKey, string> = { eligible: "Eligible (DLP)", "not-eligible": "Not eligible", pending: "Not assessed" };
export const ELIGIBILITY_OPTIONS = (Object.keys(ELIGIBILITY_LABEL) as EligibilityKey[]).map((k) => ({ value: k, label: ELIGIBILITY_LABEL[k] }));
export const eligibilityOf = (d: Pick<Defect, "eligible">): EligibilityKey => (d.eligible === null ? "pending" : d.eligible ? "eligible" : "not-eligible");
