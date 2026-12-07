/**
 * File: features/maintenance/work-orders/tones.ts
 * Purpose: Labels and badge colors for work-order status and priority, plus filter / form options.
 */
import type { BadgeTone } from "@/components/ui/badge";
import { WO_PRIORITIES, WO_STATUSES, type WorkOrderPriority, type WorkOrderStatus } from "./types";

export const WO_STATUS_LABEL: Record<WorkOrderStatus, string> = {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    ON_HOLD: "On Hold",
    COMPLETED: "Completed",
    CLOSED: "Closed",
    CANCELLED: "Cancelled",
};

export const WO_STATUS_TONE: Record<WorkOrderStatus, BadgeTone> = {
    OPEN: "primary",
    IN_PROGRESS: "warning",
    ON_HOLD: "purple",
    COMPLETED: "teal",
    CLOSED: "success",
    CANCELLED: "neutral",
};

export const WO_PRIORITY_LABEL: Record<WorkOrderPriority, string> = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    URGENT: "Urgent",
};

export const WO_PRIORITY_TONE: Record<WorkOrderPriority, BadgeTone> = {
    LOW: "neutral",
    MEDIUM: "primary",
    HIGH: "warning",
    URGENT: "danger",
};

// Dropdown / chip options
export const WO_STATUS_OPTIONS = WO_STATUSES.map((s) => ({ label: WO_STATUS_LABEL[s], value: s }));
export const WO_PRIORITY_OPTIONS = WO_PRIORITIES.map((p) => ({ label: WO_PRIORITY_LABEL[p], value: p }));
