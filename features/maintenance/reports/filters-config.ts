/**
 * File: features/maintenance/reports/filters-config.ts
 * Purpose: Which filters each report shows (client-safe): building, category (of which type), status (which list),
 *          technician, period. The API checks the status per report (400) — keep these lists equal to its labels.
 */
import type { ReportKey } from "./types";

type Option = { value: string; label: string };

const WORK_ORDER_STATUSES: Option[] = [
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "ON_HOLD", label: "On Hold" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CLOSED", label: "Closed" },
    { value: "CANCELLED", label: "Cancelled" },
];
const ASSET_STATUSES: Option[] = [
    { value: "ACTIVE", label: "Active" },
    { value: "UNDER_MAINTENANCE", label: "Under maintenance" },
    { value: "OUT_OF_SERVICE", label: "Out of service" },
    { value: "DISPOSED", label: "Disposed" },
];
const REQUEST_STATUSES: Option[] = [
    { value: "SUBMITTED", label: "Submitted" },
    { value: "APPROVED", label: "Approved" },
    { value: "CONVERTED", label: "Converted" },
    { value: "REJECTED", label: "Rejected" },
    { value: "CANCELLED", label: "Withdrawn" },
];

export type ReportFilterConfig = {
    building: boolean;
    categoryType?: "ASSET" | "PART" | "WORK_ORDER" | "PM"; // category filter of this type
    statuses?: Option[];
    technician: boolean;
    period: boolean; // PPM: month / week buckets
    dateHint: string; // what the dates select
};

export const REPORT_FILTERS: Record<ReportKey, ReportFilterConfig> = {
    "work-orders": { building: true, categoryType: "WORK_ORDER", statuses: WORK_ORDER_STATUSES, technician: true, period: false, dateHint: "Work orders created in" },
    technicians: { building: true, categoryType: "WORK_ORDER", technician: true, period: false, dateHint: "Work orders created in" },
    ppm: { building: true, categoryType: "PM", statuses: WORK_ORDER_STATUSES, technician: true, period: true, dateHint: "PPM work due in" },
    assets: { building: true, categoryType: "ASSET", statuses: ASSET_STATUSES, technician: false, period: false, dateHint: "Work orders and parts cost in" },
    parts: { building: false, categoryType: "PART", technician: false, period: false, dateHint: "Movements and parts used in" },
    "work-requests": { building: true, categoryType: "WORK_ORDER", statuses: REQUEST_STATUSES, technician: false, period: false, dateHint: "Requests sent in" },
};
