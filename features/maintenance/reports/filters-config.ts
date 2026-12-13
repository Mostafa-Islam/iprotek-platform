/**
 * File: features/maintenance/reports/filters-config.ts
 * Purpose: Which filters each report shows (client-safe): building, category (of which type), status (which list),
 *          technician, contractor (defects, Step 36), period. The API checks the status per report (400) — keep these lists equal to its labels.
 *          reportSelects() turns them into the dropdowns of the CORE filter bar (features/reports/components/report-filters.tsx,
 *          Step 37c-1) — same order as before: building, category, status, technician, contractor.
 */
import type { ReportSelect } from "@/features/reports/types";
import type { ReportFormOptions, ReportKey } from "./types";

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

// DLP defects (Step 36) — same labels as the API's DEFECT_STATUS_LABEL
const DEFECT_STATUSES: Option[] = [
    { value: "REPORTED", label: "Reported" },
    { value: "ELIGIBLE", label: "Eligible" },
    { value: "NOT_ELIGIBLE", label: "Not eligible" },
    { value: "SENT", label: "Sent to contractor" },
    { value: "INSPECTED", label: "Inspected" },
    { value: "RECTIFIED", label: "Rectified" },
    { value: "REOPENED", label: "Reopened" },
    { value: "CLOSED", label: "Closed" },
    { value: "CONVERTED", label: "Converted to work order" },
    { value: "CANCELLED", label: "Cancelled" },
];

export type ReportFilterConfig = {
    building: boolean;
    categoryType?: "ASSET" | "PART" | "WORK_ORDER" | "PM" | "DEFECT"; // category filter of this type
    contractor?: boolean; // DLP contractor (defects report)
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
    defects: { building: true, categoryType: "DEFECT", statuses: DEFECT_STATUSES, contractor: true, technician: false, period: false, dateHint: "Defects reported in" },
};

// The report's dropdowns for the core filter bar (labels and option texts as they were)
export function reportSelects(key: ReportKey, options: ReportFormOptions): ReportSelect[] {
    const config = REPORT_FILTERS[key];
    const selects: (ReportSelect | false | undefined)[] = [
        config.building && { key: "buildingId", label: "Buildings", options: options.buildings.map((b) => ({ value: b.id, label: `${b.code} · ${b.name}` })) },
        config.categoryType && {
            key: "categoryId",
            label: "Categories",
            options: options.categories.filter((c) => c.type === config.categoryType).map((c) => ({ value: c.id, label: c.name })),
        },
        config.statuses && { key: "status", label: "Statuses", options: config.statuses },
        config.technician && { key: "staffId", label: "Technicians", options: options.technicians.map((t) => ({ value: t.id, label: `${t.name} (${t.employeeId})` })) },
        config.contractor && { key: "vendorId", label: "Contractors", options: options.contractors.map((c) => ({ value: c.id, label: c.name })) },
    ];
    return selects.filter((s): s is ReportSelect => !!s);
}
