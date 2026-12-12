/**
 * File: features/maintenance/defects/data.ts
 * Purpose: Reads defects from the NestJS API (already limited to the user's data scope: assigned buildings / own = the ones
 *          I recorded or reported) + adapters API → front-end types, and the form options. Plain dates become "YYYY-MM-DD".
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { CategoryColor } from "../types";
import type { WorkOrderStatus } from "../work-orders/types";
import type { WorkRequestPhoto } from "../work-requests/types";
import type {
    Defect,
    DefectActivity,
    DefectDetail,
    DefectFormOptions,
    DefectPhoto,
    DefectSeverity,
    DefectSource,
    DefectStatus,
    EligibilityCheck,
    InspectionAction,
} from "./types";

// GET /defects → one row (GET /defects/:id adds photos, inspections, timeline, the live rule)
type ApiDefect = {
    id: string;
    defectNumber: string;
    title: string;
    description: string;
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
    severity: DefectSeverity;
    status: DefectStatus;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    source: DefectSource;
    reporterStaffId: string | null;
    reporterResidentId: string | null;
    reporterName: string;
    reportedOn: string;
    reportedById: string | null;
    ruleEligible: boolean;
    ruleReason: string;
    eligible: boolean | null;
    eligibilityOverridden: boolean;
    eligibilityReason: string | null;
    assessedAt: string | null;
    assessedByName: string | null;
    dlpPeriod: { id: string; code: string; endDate: string; vendorName: string } | null;
    vendorId: string | null;
    vendorName: string | null;
    sentAt: string | null;
    targetDate: string | null;
    rectifiedAt: string | null;
    rectificationNote: string | null;
    closedAt: string | null;
    closedByName: string | null;
    reopenCount: number;
    backCharge: boolean;
    cancelReason: string | null;
    workOrder: { id: string; woNumber: string; status: WorkOrderStatus } | null;
    request: { id: string; requestNumber: string } | null;
    photoCount: number;
    inspectionCount: number;
    overdue: boolean;
    createdAt: string;
    updatedAt: string;
    // detail only
    photos?: (Omit<DefectPhoto, "inspectionId" | "uploadedById"> & { inspectionId: string | null; uploadedById: string | null })[];
    inspections?: {
        id: string;
        inspectedOn: string;
        attendees: string[];
        contractorRep: string | null;
        findings: string;
        agreedAction: InspectionAction;
        targetDate: string | null;
        recordedByName: string;
        createdAt: string;
        photoIds: string[];
    }[];
    activity?: DefectActivity[];
    requestPhotos?: WorkRequestPhoto[];
    eligibilityCheck?: EligibilityCheck | null;
};

// GET /defects/form-options
type ApiFormOptions = Omit<DefectFormOptions, "levels" | "units" | "categories"> & {
    levels: { id: string; buildingId: string; code: string; name: string; sortOrder: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA"; type: string }[];
    categories: { id: string; name: string; color: string }[];
};

const opt = <T,>(v: T | null | undefined) => v ?? undefined;
const day = (iso: string) => iso.slice(0, 10);
const optDay = (iso: string | null | undefined) => (iso ? day(iso) : undefined);

// API row → front-end Defect
function toDefect(d: ApiDefect): Defect {
    return {
        id: d.id,
        defectNumber: d.defectNumber,
        title: d.title,
        description: d.description,
        categoryId: opt(d.categoryId),
        categoryName: opt(d.categoryName),
        categoryColor: opt(d.categoryColor) as CategoryColor | undefined,
        severity: d.severity,
        status: d.status,
        buildingId: d.buildingId,
        buildingCode: d.buildingCode,
        buildingName: d.buildingName,
        levelId: opt(d.levelId),
        levelName: opt(d.levelName),
        unitId: opt(d.unitId),
        unitNumber: opt(d.unitNumber),
        source: d.source,
        reporterStaffId: opt(d.reporterStaffId),
        reporterResidentId: opt(d.reporterResidentId),
        reporterName: d.reporterName,
        reportedOn: day(d.reportedOn),
        reportedById: opt(d.reportedById),
        ruleEligible: d.ruleEligible,
        ruleReason: d.ruleReason,
        eligible: d.eligible,
        eligibilityOverridden: d.eligibilityOverridden,
        eligibilityReason: opt(d.eligibilityReason),
        assessedAt: opt(d.assessedAt),
        assessedByName: opt(d.assessedByName),
        dlpPeriod: d.dlpPeriod ? { ...d.dlpPeriod, endDate: day(d.dlpPeriod.endDate) } : undefined,
        vendorId: opt(d.vendorId),
        vendorName: opt(d.vendorName),
        sentAt: opt(d.sentAt),
        targetDate: optDay(d.targetDate),
        rectifiedAt: opt(d.rectifiedAt),
        rectificationNote: opt(d.rectificationNote),
        closedAt: opt(d.closedAt),
        closedByName: opt(d.closedByName),
        reopenCount: d.reopenCount,
        backCharge: d.backCharge,
        cancelReason: opt(d.cancelReason),
        workOrder: opt(d.workOrder),
        request: opt(d.request),
        photoCount: d.photoCount,
        inspectionCount: d.inspectionCount,
        overdue: d.overdue,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
    };
}

// List filters the API understands (dashboard links use the same ones)
export type DefectQuery = {
    status?: DefectStatus[];
    buildingId?: string;
    vendorId?: string;
    dlpPeriodId?: string;
    eligibility?: "eligible" | "not-eligible" | "pending";
    overdue?: boolean;
    open?: boolean;
};

// Defects in the user's scope
export async function getDefects(filter: DefectQuery = {}): Promise<Defect[]> {
    const query = apiQuery({ ...filter, overdue: filter.overdue ? "true" : undefined, open: filter.open ? "true" : undefined });
    const rows = (await apiGet<ApiDefect[]>(`/defects${query}`)) ?? [];
    return rows.map(toDefect);
}

// One defect with photos, inspections, timeline and (before sending) the live DLP check; undefined → 404 page
export async function getDefect(id: string): Promise<DefectDetail | undefined> {
    const row = await apiGet<ApiDefect>(`/defects/${id}`);
    if (!row) return undefined;
    const check = row.eligibilityCheck ?? null;
    return {
        ...toDefect(row),
        photos: (row.photos ?? []).map((p) => ({ ...p, inspectionId: opt(p.inspectionId), uploadedById: opt(p.uploadedById) })),
        inspections: (row.inspections ?? []).map((i) => ({ ...i, inspectedOn: day(i.inspectedOn), contractorRep: opt(i.contractorRep), targetDate: optDay(i.targetDate) })),
        activity: row.activity ?? [],
        requestPhotos: row.requestPhotos ?? [],
        eligibilityCheck: check && { ...check, periods: check.periods.map((p) => ({ ...p, handoverDate: day(p.handoverDate), endDate: day(p.endDate) })) },
    };
}

// Places in reach, DEFECT categories, staff + residents (reporter), the "defects" setting
export async function getDefectFormOptions(): Promise<DefectFormOptions | undefined> {
    const o = await apiGet<ApiFormOptions>("/defects/form-options");
    if (!o) return undefined;
    return {
        ...o,
        levels: o.levels.map(({ sortOrder, ...l }) => ({ ...l, order: sortOrder })),
        units: o.units.map((u) => ({
            id: u.id,
            buildingId: u.buildingId,
            levelId: u.levelId,
            number: u.number,
            code: u.number,
            name: u.number,
            category: u.category === "UNIT" ? "unit" : "area",
            rawType: u.type,
        })),
        categories: o.categories.map((c) => ({ ...c, color: c.color as CategoryColor })),
    };
}
