/**
 * File: features/maintenance/work-orders/status.ts
 * Purpose: The work-order status flow on the front end — the SAME table as the API
 *          (src/maintenance/work-orders/work-order-status.ts; keep both in step).
 *          Used to show only the status buttons that make sense; the API still decides.
 */
import type { WorkOrderStatus } from "./types";

// Allowed next statuses
export const TRANSITIONS: Record<WorkOrderStatus, readonly WorkOrderStatus[]> = {
    OPEN: ["IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["ON_HOLD", "COMPLETED", "CANCELLED"],
    ON_HOLD: ["IN_PROGRESS", "CANCELLED"],
    COMPLETED: ["CLOSED", "IN_PROGRESS"],
    CLOSED: [],
    CANCELLED: [],
};

// Not finished yet / final
export const OPEN_STATUSES: readonly WorkOrderStatus[] = ["OPEN", "IN_PROGRESS", "ON_HOLD"];
export const FINAL_STATUSES: readonly WorkOrderStatus[] = ["CLOSED", "CANCELLED"];

export const canMove = (from: WorkOrderStatus, to: WorkOrderStatus) => TRANSITIONS[from].includes(to);

// The buttons of the detail header: which move, its label, and whether it needs approval
export type StatusAction = {
    key: "start" | "hold" | "resume" | "complete" | "close" | "reopen" | "cancel";
    label: string;
    to: WorkOrderStatus;
    from: readonly WorkOrderStatus[];
    approve?: boolean;      // needs work-orders.approve (Close)
    dialog: boolean;        // asks for notes / labor / signature first
    danger?: boolean;
};

export const STATUS_ACTIONS: StatusAction[] = [
    { key: "start", label: "Start", to: "IN_PROGRESS", from: ["OPEN"], dialog: false },
    { key: "resume", label: "Resume", to: "IN_PROGRESS", from: ["ON_HOLD"], dialog: false },
    { key: "hold", label: "Hold", to: "ON_HOLD", from: ["IN_PROGRESS"], dialog: true },
    { key: "complete", label: "Complete", to: "COMPLETED", from: ["IN_PROGRESS"], dialog: true },
    { key: "close", label: "Close / Approve", to: "CLOSED", from: ["COMPLETED"], approve: true, dialog: true },
    { key: "reopen", label: "Reopen", to: "IN_PROGRESS", from: ["COMPLETED"], dialog: true },
    { key: "cancel", label: "Cancel", to: "CANCELLED", from: ["OPEN", "IN_PROGRESS", "ON_HOLD"], dialog: true, danger: true },
];
