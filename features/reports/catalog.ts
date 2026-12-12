/**
 * File: features/reports/catalog.ts
 * Purpose: The reports shown on the /reports landing page (core, client-safe DATA — no module code imported):
 *          key (same as the API's REPORT_KEYS), title, description, the module it belongs to (cards hide without
 *          the module), icon. A new module adds its reports here as data; their pages live in the module.
 */
import { Bug, CalendarCheck, ClipboardList, Gauge, HardHat, Package, Boxes, type LucideIcon } from "lucide-react";
import type { ModuleKey } from "@/config/modules";

export type ReportInfo = {
    key: string;
    title: string;
    description: string;
    module: ModuleKey;
    icon: LucideIcon;
};

export const REPORTS: ReportInfo[] = [
    { key: "work-orders", title: "Work Orders Summary", description: "Counts by status, priority, category and building; overdue; average response and completion time", module: "maintenance", icon: Gauge },
    { key: "technicians", title: "Technician Performance", description: "Assigned, completed and overdue work orders and average completion time per technician", module: "maintenance", icon: HardHat },
    { key: "ppm", title: "PPM Compliance", description: "Planned vs completed vs overdue preventive maintenance per month or week, and the compliance rate", module: "maintenance", icon: CalendarCheck },
    { key: "assets", title: "Assets", description: "Assets by status, category and building, with work orders and parts cost per asset", module: "maintenance", icon: Boxes },
    { key: "parts", title: "Spare Parts", description: "Current stock, low-stock list, movements in the period and parts used per work order", module: "maintenance", icon: Package },
    { key: "work-requests", title: "Work Requests", description: "Residents' requests by building and status; average time to convert and to close", module: "maintenance", icon: ClipboardList },
    // Step 36 (DLP tracking)
    { key: "defects", title: "Contractor Defects (DLP)", description: "Defects reported after handover per contractor: open, overdue, fixed within the fix-by date, days to rectify, back-charges", module: "maintenance", icon: Bug },
];

// One report by key (undefined = unknown → 404)
export const reportInfo = (key: string) => REPORTS.find((r) => r.key === key);
