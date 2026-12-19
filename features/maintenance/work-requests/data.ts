/**
 * File: features/maintenance/work-requests/data.ts
 * Purpose: Reads work requests from the NestJS API (already limited to the user's data scope:
 *          a requester gets only their own) + the adapters API → front-end types, and the form options.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { CategoryColor } from "../types";
import type { WorkOrderPriority, WorkOrderStatus } from "../work-orders/types";
import type { DefectStatus } from "../defects/types";
import type { LinkedWorkOrder, WorkRequest, WorkRequestFormOptions, WorkRequestPhoto, WorkRequestStatus } from "./types";

// GET /work-requests → one row (GET /work-requests/:id adds photos + reviewer + work-order details)
type ApiWorkRequest = {
    id: string;
    requestNumber: string;
    title: string;
    description: string;
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
    priority: WorkOrderPriority | null;
    status: WorkRequestStatus;
    kind: WorkRequest["kind"]; // Step 44
    source: WorkRequest["source"];
    buildingId: string;
    buildingName: string;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    requestedById: string | null;
    requesterName: string;
    requesterResidentId: string | null;
    requesterStaffId: string | null;
    reviewedByName?: string | null;
    reviewedAt: string | null;
    rejectionReason: string | null;
    workOrder: {
        id: string;
        woNumber: string;
        status: WorkOrderStatus;
        startedAt?: string | null;
        completedAt?: string | null;
        closedAt?: string | null;
        completionNotes?: string | null;
        updatedAt?: string;
    } | null;
    // Converted into a DLP defect (Step 36); detail adds the dates
    defect: { id: string; defectNumber: string; status: DefectStatus; targetDate?: string | null; rectifiedAt?: string | null; closedAt?: string | null; updatedAt?: string } | null;
    dlp?: { eligible: boolean; reason: string } | null;
    photoCount: number;
    photos?: WorkRequestPhoto[];
    createdAt: string;
    updatedAt: string;
};

// GET /work-requests/form-options
type ApiFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; sortOrder: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA"; type: string }[];
    categories: { id: string; name: string; color: string }[];
    defaults: { buildingId: string; levelId: string; unitId: string } | null;
    requesterKind: "resident" | "staff" | "admin";
};

const opt = <T,>(v: T | null | undefined) => v ?? undefined;

// API work-order summary → LinkedWorkOrder
function toLinked(w: NonNullable<ApiWorkRequest["workOrder"]>): LinkedWorkOrder {
    return {
        id: w.id,
        woNumber: w.woNumber,
        status: w.status,
        startedAt: opt(w.startedAt),
        completedAt: opt(w.completedAt),
        closedAt: opt(w.closedAt),
        completionNotes: opt(w.completionNotes),
        updatedAt: w.updatedAt,
    };
}

// API row → front-end WorkRequest
function toWorkRequest(r: ApiWorkRequest): WorkRequest {
    return {
        id: r.id,
        requestNumber: r.requestNumber,
        title: r.title,
        description: r.description,
        categoryId: opt(r.categoryId),
        categoryName: opt(r.categoryName),
        categoryColor: opt(r.categoryColor) as CategoryColor | undefined,
        priority: opt(r.priority),
        status: r.status,
        kind: r.kind,
        source: r.source,
        buildingId: r.buildingId,
        buildingName: r.buildingName,
        levelId: opt(r.levelId),
        levelName: opt(r.levelName),
        unitId: opt(r.unitId),
        unitNumber: opt(r.unitNumber),
        requestedById: opt(r.requestedById),
        requesterName: r.requesterName,
        requesterResidentId: opt(r.requesterResidentId),
        requesterStaffId: opt(r.requesterStaffId),
        reviewedByName: opt(r.reviewedByName),
        reviewedAt: opt(r.reviewedAt),
        rejectionReason: opt(r.rejectionReason),
        workOrder: r.workOrder ? toLinked(r.workOrder) : undefined,
        defect: r.defect
            ? {
                  id: r.defect.id,
                  defectNumber: r.defect.defectNumber,
                  status: r.defect.status,
                  targetDate: r.defect.targetDate ? r.defect.targetDate.slice(0, 10) : undefined,
                  rectifiedAt: opt(r.defect.rectifiedAt),
                  closedAt: opt(r.defect.closedAt),
                  updatedAt: r.defect.updatedAt,
              }
            : undefined,
        dlp: opt(r.dlp),
        photoCount: r.photoCount,
        photos: r.photos,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
    };
}

// Requests in the user's scope (a requester: only their own)
// status = several statuses (the dashboard's "waiting for review" = SUBMITTED, APPROVED)
export async function getWorkRequests(filter: { status?: WorkRequestStatus[] } = {}): Promise<WorkRequest[]> {
    const rows = (await apiGet<ApiWorkRequest[]>(`/work-requests${apiQuery(filter)}`)) ?? [];
    return rows.map(toWorkRequest);
}

// One request with photos and the linked work order; undefined → 404 page
export async function getWorkRequest(id: string): Promise<WorkRequest | undefined> {
    const row = await apiGet<ApiWorkRequest>(`/work-requests/${id}`);
    return row ? toWorkRequest(row) : undefined;
}

// Places this user may request work for + work-order categories
export async function getWorkRequestFormOptions(): Promise<WorkRequestFormOptions | undefined> {
    const o = await apiGet<ApiFormOptions>("/work-requests/form-options");
    if (!o) return undefined;
    return {
        buildings: o.buildings,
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
        defaults: o.defaults,
        requesterKind: o.requesterKind,
    };
}
