/**
 * File: features/services/status.ts
 * Purpose: The service request flow — ⚠ COPY of the API's src/services/requests/service-request-status.ts (change both) — and the
 *          buttons the API will accept; isWorse() = a form item that got worse since the move-in (⚠ inspection-rules.ts).
 *          Pure (no "@/" imports) so status.test.mts can run it.
 */
import type { Condition, RequestStatus } from "./types.ts";

export const REQUEST_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
    REQUESTED: ["APPROVED", "REJECTED", "CANCELLED"],
    APPROVED: ["SCHEDULED", "CANCELLED"],
    SCHEDULED: ["SCHEDULED", "IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["DONE", "CANCELLED"],
    DONE: [],
    REJECTED: [],
    CANCELLED: [],
};

const can = (from: RequestStatus, to: RequestStatus) => REQUEST_TRANSITIONS[from].includes(to);

export type RequestStep = "approve" | "reject" | "assign" | "start" | "done" | "charge" | "uncharge" | "cancel";

// The steps open now for this user (approve = decide, assign, charge, cancel · edit = do the work)
export function requestSteps(r: { status: RequestStatus; price: number | null; charged: boolean }, may: { edit: boolean; approve: boolean }): RequestStep[] {
    const steps: [RequestStep, boolean][] = [
        ["approve", may.approve && can(r.status, "APPROVED")],
        ["reject", may.approve && can(r.status, "REJECTED")],
        ["assign", may.approve && can(r.status, "SCHEDULED")],
        ["start", may.edit && can(r.status, "IN_PROGRESS")],
        ["done", may.edit && can(r.status, "DONE")],
        ["charge", may.approve && r.status === "DONE" && r.price !== null && !r.charged],
        ["uncharge", may.approve && r.charged],
        ["cancel", may.approve && can(r.status, "CANCELLED")],
    ];
    return steps.filter(([, open]) => open).map(([step]) => step);
}

const RANK: Record<Condition, number> = { GOOD: 0, FAIR: 1, DAMAGED: 2 };
export const isWorse = (before: Condition | null | undefined, now: Condition | null | undefined) => !!before && !!now && RANK[now] > RANK[before];
