/**
 * File: features/maintenance/reports/types.ts
 * Purpose: Types of the Maintenance reports (client-safe): their keys, filters and form options.
 *          The report shape itself (ReportResult) is core: features/reports/types.ts (Step 37c-1).
 */

export type ReportKey = "work-orders" | "technicians" | "ppm" | "assets" | "parts" | "work-requests" | "defects";

// Filters (URL search params of /reports/<key>; dates YYYY-MM-DD in the company time zone)
export type ReportFilters = {
    from: string;
    to: string;
    buildingId?: string;
    categoryId?: string;
    status?: string;
    staffId?: string;
    vendorId?: string; // contractor (defects report, Step 36)
    period?: "week" | "month";
};

// GET /reports/form-options (inside the user's scope)
export type ReportFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    categories: { id: string; name: string; type: "ASSET" | "PART" | "WORK_ORDER" | "PM" | "DEFECT" }[];
    technicians: { id: string; name: string; employeeId: string }[];
    contractors: { id: string; name: string; vendorCode: string }[]; // vendors with a DLP period (Step 36)
};
