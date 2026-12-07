/**
 * File: features/maintenance/work-requests/status.ts
 * Purpose: The work-request status flow on the front end — the SAME table as the API
 *          (src/maintenance/work-requests/work-request-status.ts; keep both in step).
 *          Used to show only the buttons that make sense; the API still decides.
 */
import type { WorkRequestStatus } from "./types";

export const TRANSITIONS: Record<WorkRequestStatus, readonly WorkRequestStatus[]> = {
    SUBMITTED: ["APPROVED", "REJECTED", "CONVERTED", "CANCELLED"],
    APPROVED: ["REJECTED", "CONVERTED"],
    REJECTED: [],
    CONVERTED: [],
    CANCELLED: [],
};

export const canMoveRequest = (from: WorkRequestStatus, to: WorkRequestStatus) => TRANSITIONS[from].includes(to);

// Still waiting for a decision (a reviewer can act on it)
export const OPEN_REQUEST_STATUSES: readonly WorkRequestStatus[] = ["SUBMITTED", "APPROVED"];
