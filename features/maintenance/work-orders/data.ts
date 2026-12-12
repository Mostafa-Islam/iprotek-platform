/**
 * File: features/maintenance/work-orders/data.ts
 * Purpose: Reads work orders from the NestJS API (already limited to the user's data scope)
 *          + the adapters API → front-end types, and the form options.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { WorkOrderSettings } from "@/features/settings/schema";
import type { CategoryColor } from "../types";
import type { WorkRequestPhoto } from "../work-requests/types";
import type { AppointmentStatus } from "../appointments/types";
import type { IssuablePart, WorkOrder, WorkOrderActivity, WorkOrderFormOptions, WorkOrderPartLine, WorkOrderPhoto, WorkOrderPriority, WorkOrderStatus } from "./types";

// Checklist item as the API sends it
type ApiTask = { id: string; title: string; done: boolean; doneAt: string | null; doneByName: string | null };

// GET /work-orders → one row (GET /work-orders/:id adds "activity")
type ApiWorkOrder = {
    id: string;
    woNumber: string;
    title: string;
    description: string | null;
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
    priority: WorkOrderPriority | null;
    status: WorkOrderStatus;
    buildingId: string;
    buildingName: string;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    assetId: string | null;
    assetCode: string | null;
    assetName: string | null;
    dueDate: string | null;
    overdue: boolean;
    requesterResidentId: string | null;
    requesterName: string | null;
    requesterDisplay: string | null;
    assignees: { id: string; name: string; employeeId: string }[];
    createdByName: string | null;
    closedByName: string | null;
    startedAt: string | null;
    completedAt: string | null;
    closedAt: string | null;
    laborHours: string | null; // Decimal arrives as a string
    laborCost: string | null;
    completionNotes: string | null;
    signatureName: string | null;
    createdAt: string;
    updatedAt: string;
    activity?: WorkOrderActivity[];
    request: { id: string; requestNumber: string; photos?: WorkRequestPhoto[] } | null; // photos: detail only
    defect?: { id: string; defectNumber: string; backCharge: boolean } | null; // detail only (Step 36)
    photos?: (Omit<WorkOrderPhoto, "uploadedById"> & { uploadedById: string | null })[]; // detail only
    ppmPlan: { id: string; planNumber: string; title: string } | null;
    ppmPreviousOpen: boolean;
    ppmAssets: { id: string; assetCode: string; name: string }[];
    estimatedMinutes: number | null;
    _count: { tasks: number };
    tasks?: ApiTask[];
    vendor: { id: string; vendorCode: string; name: string } | null;
    partsCost: number;
    totalCost: number;
    parts?: WorkOrderPartLine[]; // detail only (numbers already)
    visit: { id: string; status: AppointmentStatus; startsAt: string | null; endsAt: string | null; changeRequested: boolean } | null; // open tenant visit (Step 35)
};

// GET /work-orders/form-options
type ApiFormOptions = {
    settings: WorkOrderSettings;
    myStaffId: string | null;
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; sortOrder: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA"; type: string }[];
    staff: { id: string; employeeId: string; name: string; jobTitle: string; skills: string[] }[];
    categories: { id: string; name: string; color: string }[];
    assets: { id: string; assetCode: string; name: string; buildingId: string; levelId: string | null; unitId: string | null; status: string }[];
    residents: { id: string; name: string; buildingId: string; unitId: string; unitNumber: string }[];
    vendors: { id: string; vendorCode: string; name: string; serviceIds: string[] }[];
};

// null → undefined helpers
const opt = <T,>(v: T | null) => v ?? undefined;
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : undefined);
const num = (v: string | null) => (v === null ? undefined : Number(v));

// API row → front-end WorkOrder
function toWorkOrder(w: ApiWorkOrder): WorkOrder {
    return {
        id: w.id,
        woNumber: w.woNumber,
        title: w.title,
        description: opt(w.description),
        categoryId: opt(w.categoryId),
        categoryName: opt(w.categoryName),
        categoryColor: opt(w.categoryColor) as CategoryColor | undefined,
        priority: opt(w.priority),
        status: w.status,
        buildingId: w.buildingId,
        buildingName: w.buildingName,
        levelId: opt(w.levelId),
        levelName: opt(w.levelName),
        unitId: opt(w.unitId),
        unitNumber: opt(w.unitNumber),
        assetId: opt(w.assetId),
        assetCode: opt(w.assetCode),
        assetName: opt(w.assetName),
        dueDate: day(w.dueDate),
        overdue: w.overdue,
        requesterResidentId: opt(w.requesterResidentId),
        requesterName: opt(w.requesterName),
        requesterDisplay: opt(w.requesterDisplay),
        assignees: w.assignees,
        createdByName: opt(w.createdByName),
        closedByName: opt(w.closedByName),
        startedAt: opt(w.startedAt),
        completedAt: opt(w.completedAt),
        closedAt: opt(w.closedAt),
        laborHours: num(w.laborHours),
        laborCost: num(w.laborCost),
        completionNotes: opt(w.completionNotes),
        signatureName: opt(w.signatureName),
        createdAt: w.createdAt,
        updatedAt: w.updatedAt,
        activity: w.activity,
        request: w.request ?? undefined,
        defect: w.defect ?? undefined,
        photos: w.photos?.map((p) => ({ ...p, uploadedById: opt(p.uploadedById) })),
        ppmPlan: w.ppmPlan ?? undefined,
        ppmPreviousOpen: w.ppmPreviousOpen,
        ppmAssets: w.ppmAssets,
        estimatedMinutes: opt(w.estimatedMinutes),
        taskCount: w._count.tasks,
        tasks: w.tasks?.map((t) => ({ id: t.id, title: t.title, done: t.done, doneAt: opt(t.doneAt), doneByName: opt(t.doneByName) })),
        vendor: w.vendor ?? undefined,
        partsCost: w.partsCost,
        totalCost: w.totalCost,
        parts: w.parts,
        visit: w.visit ? { ...w.visit, startsAt: opt(w.visit.startsAt), endsAt: opt(w.visit.endsAt) } : undefined,
    };
}

// Work orders in the user's scope; optionally of one asset (asset detail page)
// Filters the API applies with its own rules (overdue / due today / completed this month in the company time zone)
export type WorkOrderListFilter = {
    assetId?: string;
    buildingId?: string; // building / unit pages ("Work Orders" tab, "View all")
    unitId?: string;
    status?: WorkOrderStatus[];
    overdue?: boolean;
    due?: "today";
    completed?: "month";
    checklist?: "open";
    source?: "ppm" | "manual";
};

export async function getWorkOrders(filter: WorkOrderListFilter = {}): Promise<WorkOrder[]> {
    const query = apiQuery({ ...filter, overdue: filter.overdue ? "true" : undefined });
    const rows = (await apiGet<ApiWorkOrder[]>(`/work-orders${query}`)) ?? [];
    return rows.map(toWorkOrder);
}

// One work order with its timeline; undefined → 404 page (missing or outside the scope)
export async function getWorkOrder(id: string): Promise<WorkOrder | undefined> {
    const row = await apiGet<ApiWorkOrder>(`/work-orders/${id}`);
    return row ? toWorkOrder(row) : undefined;
}

// Lists for the Add / Edit form (scoped by the API) + the work-order settings
export async function getWorkOrderFormOptions(): Promise<WorkOrderFormOptions | undefined> {
    const o = await apiGet<ApiFormOptions>("/work-orders/form-options");
    if (!o) return undefined;
    return {
        settings: o.settings,
        myStaffId: o.myStaffId,
        buildings: o.buildings,
        // Shapes the shared LocationPicker understands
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
        staff: o.staff,
        categories: o.categories.map((c) => ({ ...c, color: c.color as CategoryColor })),
        assets: o.assets.map((a) => ({ ...a, levelId: opt(a.levelId), unitId: opt(a.unitId) })),
        residents: o.residents,
        vendors: o.vendors,
    };
}

// Parts that can be issued to this work order now (work-orders.edit, inside the scope)
export async function getWorkOrderPartsOptions(id: string): Promise<IssuablePart[]> {
    return (await apiGet<IssuablePart[]>(`/work-orders/${id}/parts-options`)) ?? [];
}
