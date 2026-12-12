/**
 * File: features/maintenance/defects/payload.ts
 * Purpose: Defect form values ↔ API bodies; a defect → Add Work Order form values (Convert); a work request → the
 *          "Convert to defect" values (priority → severity).
 */
import type { WorkOrderFormValues } from "../work-orders/schema";
import { emptyWorkOrderValues } from "../work-orders/payload";
import type { WorkRequest } from "../work-requests/types";
import type { DefectFormValues, DefectFromRequestFormValues } from "./schema";
import type { Defect, DefectSeverity, DefectSource } from "./types";

// What POST / PATCH /defects receive
export type DefectPayload = {
    title: string;
    description: string;
    categoryId: string | null;
    severity: DefectSeverity;
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
    source: DefectSource;
    reporterStaffId: string | null;
    reporterResidentId: string | null;
    reporterName: string | null;
    reportedOn: string;
};

// What POST /work-requests/:id/convert-to-defect receives (place = the request's)
export type DefectFromRequestPayload = Pick<DefectPayload, "title" | "description" | "categoryId" | "severity" | "buildingId" | "levelId" | "unitId">;

export function toDefectPayload(v: DefectFormValues): DefectPayload {
    return {
        title: v.title,
        description: v.description,
        categoryId: v.categoryId || null,
        severity: v.severity,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.levelId && v.unitId ? v.unitId : null, // a unit always goes with its level
        source: v.source,
        reporterStaffId: v.source === "STAFF" ? v.reporterStaffId || null : null,
        reporterResidentId: v.source === "RESIDENT" ? v.reporterResidentId || null : null,
        reporterName: v.source === "INSPECTION" ? v.reporterName || null : null,
        reportedOn: v.reportedOn,
    };
}

// Start values of the Report form: today, reported by me (my staff record)
export function emptyDefectValues(today: string, myStaffId: string | null): DefectFormValues {
    return {
        title: "",
        description: "",
        categoryId: "",
        severity: "MEDIUM",
        buildingId: "",
        levelId: "",
        unitId: "",
        source: "STAFF",
        reporterStaffId: myStaffId ?? "",
        reporterResidentId: "",
        reporterName: "",
        reportedOn: today,
    };
}

// Edit: the defect → form values
export function toDefectFormValues(d: Defect): DefectFormValues {
    return {
        title: d.title,
        description: d.description,
        categoryId: d.categoryId ?? "",
        severity: d.severity,
        buildingId: d.buildingId,
        levelId: d.levelId ?? "",
        unitId: d.unitId ?? "",
        source: d.source,
        reporterStaffId: d.reporterStaffId ?? "",
        reporterResidentId: d.reporterResidentId ?? "",
        reporterName: d.source === "INSPECTION" ? d.reporterName : "",
        reportedOn: d.reportedOn,
    };
}

// Severity guessed from the requester's priority (the reviewer can change it)
const SEVERITY_FROM_PRIORITY: Record<string, DefectSeverity> = { LOW: "LOW", MEDIUM: "MEDIUM", HIGH: "HIGH", URGENT: "CRITICAL" };

// Work request → "Convert to defect" start values
export function defectValuesFromRequest(r: WorkRequest): DefectFromRequestFormValues {
    return { title: r.title, description: r.description, categoryId: "", severity: SEVERITY_FROM_PRIORITY[r.priority ?? ""] ?? "MEDIUM" };
}

export function toDefectFromRequestPayload(v: DefectFromRequestFormValues, r: WorkRequest): DefectFromRequestPayload {
    return { title: v.title, description: v.description, categoryId: v.categoryId || null, severity: v.severity, buildingId: r.buildingId, levelId: r.levelId ?? null, unitId: r.unitId ?? null };
}

// Defect → Add Work Order form values (Convert: not eligible, or a back-charge)
export function workOrderValuesFromDefect(d: Defect): WorkOrderFormValues {
    return {
        ...emptyWorkOrderValues({ buildingId: d.buildingId, levelId: d.levelId, unitId: d.unitId }),
        title: d.title,
        description: `${d.description}\n\n(From defect ${d.defectNumber}, reported by ${d.reporterName})`,
        priority: d.severity === "CRITICAL" ? "URGENT" : d.severity,
    };
}
