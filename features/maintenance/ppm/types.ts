/**
 * File: features/maintenance/ppm/types.ts
 * Purpose: Types for PPM (preventive maintenance) plans — Maintenance module. Enum values are the same
 *          as the API. PpmFormOptions = what GET /ppm/form-options returns (lists limited to the user's scope).
 */
import type { CategoryColor } from "../types";
import type { WorkOrderPriority, WorkOrderStatus } from "../work-orders/types";
import type { FrequencyUnit } from "./schedule";

export type { FrequencyUnit };
export const PPM_STATUSES = ["ACTIVE", "PAUSED"] as const;
export type PpmStatus = (typeof PPM_STATUSES)[number];
export type PpmAssignmentMode = "STAFF" | "SKILL";
export type PpmWorkOrderMode = "PER_ASSET" | "SINGLE";

export type PpmPlan = {
    id: string;
    planNumber: string;         // PPM-0001
    title: string;
    description?: string;
    categoryId: string;         // PM category
    categoryName: string;
    categoryColor: CategoryColor;
    workOrderCategoryId?: string; // copied to the work orders
    workOrderCategoryName?: string;
    priority?: WorkOrderPriority;
    // Where
    buildingId: string;
    buildingName: string;
    levelId?: string;
    levelName?: string;
    unitId?: string;
    unitNumber?: string;
    assets: { id: string; assetCode: string; name: string; status: string }[];
    workOrderMode: PpmWorkOrderMode;
    // Who
    assignmentMode: PpmAssignmentMode;
    assignees: { id: string; name: string; employeeId: string }[];
    skill?: string;
    estimatedMinutes?: number;
    // Schedule
    frequencyUnit: FrequencyUnit;
    interval: number;
    frequencyLabel: string;     // "Quarterly", "Every 2 weeks"
    startDate: string;          // "YYYY-MM-DD"
    endDate?: string;
    leadDays: number;
    needsAppointment: boolean;  // Step 35: each work order gets a visit to book with the unit's resident
    nextDueDate: string;        // next due date not generated yet
    nextCreateOn: string;       // nextDueDate − leadDays
    status: PpmStatus;
    ended: boolean;             // end date passed (computed by the API)
    pausedAt?: string;
    lastRunAt?: string;
    lastRunNote?: string;       // what the generator skipped
    // Computed by the API (company time zone)
    overdue: boolean;           // an open work order past its due date
    upcomingDue?: string;       // earliest open work order or the next due date
    dueThisWeek: boolean;
    tasks: { id: string; title: string }[]; // checklist copied into every work order
    taskCount: number;
    workOrderCount: number;
    openWorkOrders: number;
    createdAt: string;
    updatedAt: string;
};

// One generated work order in the plan's history
export type PpmHistoryRow = {
    id: string;
    woNumber: string;
    title: string;
    status: WorkOrderStatus;
    dueDate?: string;
    completedAt?: string;
    assetCode?: string;
    assetCount: number;         // SINGLE mode: assets listed on the work order
    ppmPreviousOpen: boolean;
    onTime: boolean | null;     // null = not finished
    overdue: boolean;
};

// GET /ppm/:id
export type PpmPlanDetail = PpmPlan & {
    today: string;              // company "today" (Edit form preview)
    createdByName?: string;
    pausedByName?: string;
    nextDueDates: string[];     // next 3 still to be generated
    completionRate: number | null; // %
    onTimeRate: number | null;     // %
    countedWorkOrders: number;
    doneWorkOrders: number;
    history: PpmHistoryRow[];
};

// GET /ppm (plans + the company's "today" + whether the "Run scheduler" test button is allowed)
export type PpmList = { today: string; allowAsOf: boolean; plans: PpmPlan[] };

// GET /ppm/form-options
export type PpmFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; order: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; code: string; name: string; category: "unit" | "area"; rawType: string }[];
    pmCategories: { id: string; name: string; color: CategoryColor }[];
    workOrderCategories: { id: string; name: string; color: CategoryColor }[];
    assets: { id: string; assetCode: string; name: string; buildingId: string; status: string }[];
    staff: { id: string; employeeId: string; name: string; jobTitle: string; skills: string[]; buildingIds: string[] }[];
    skills: string[];
};

// What the PPM pages may do (from the user's permissions)
export type PpmPermissions = { create: boolean; edit: boolean; delete: boolean };
