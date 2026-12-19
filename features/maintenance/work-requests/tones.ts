/**
 * File: features/maintenance/work-requests/tones.ts
 * Purpose: Labels, badge colors and filter options for work-request statuses
 *          (+ what each status means for the requester).
 */
import type { BadgeTone } from "@/components/ui/badge";
import { WR_STATUSES, type WorkRequestStatus } from "./types";

export const WR_STATUS_LABEL: Record<WorkRequestStatus, string> = {
    SUBMITTED: "Submitted",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CONVERTED: "Converted",
    CANCELLED: "Cancelled",
};

export const WR_STATUS_TONE: Record<WorkRequestStatus, BadgeTone> = {
    SUBMITTED: "primary",
    APPROVED: "teal",
    REJECTED: "danger",
    CONVERTED: "success",
    CANCELLED: "neutral",
};

// Short explanation shown to the requester on their request
export const WR_STATUS_HELP: Record<WorkRequestStatus, string> = {
    SUBMITTED: "Waiting for review. You can still edit or withdraw it.",
    APPROVED: "Accepted — a work order will be created for it.",
    REJECTED: "Not accepted. See the reason below.",
    CONVERTED: "A work order (or a building defect, under the contractor's warranty) was created. Follow its progress below.",
    CANCELLED: "You withdrew this request.",
};

// Where it came from; the form itself needs no badge (Step 44)
export const WR_SOURCE_LABEL: Record<string, string | null> = { PORTAL: null, OFFICE: "Sent by the office", ASSISTANT: "AI assistant", WHATSAPP: "WhatsApp" };

export const WR_STATUS_OPTIONS = WR_STATUSES.map((s) => ({ label: WR_STATUS_LABEL[s], value: s }));
