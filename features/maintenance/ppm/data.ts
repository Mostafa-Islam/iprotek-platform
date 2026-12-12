/**
 * File: features/maintenance/ppm/data.ts
 * Purpose: Reads PPM plans from the NestJS API (already limited to the user's data scope)
 *          + the adapters API → front-end types, and the form options.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { CategoryColor } from "../types";
import type { WorkOrderPriority, WorkOrderStatus } from "../work-orders/types";
import type { FrequencyUnit, PpmAssignmentMode, PpmFormOptions, PpmHistoryRow, PpmList, PpmPlan, PpmPlanDetail, PpmStatus, PpmWorkOrderMode } from "./types";

// GET /ppm → one plan (dates of @db.Date columns arrive as "2027-01-31T00:00:00.000Z")
type ApiPlan = {
    id: string;
    planNumber: string;
    title: string;
    description: string | null;
    categoryId: string;
    categoryName: string;
    categoryColor: string;
    workOrderCategoryId: string | null;
    workOrderCategoryName: string | null;
    priority: WorkOrderPriority | null;
    buildingId: string;
    buildingName: string;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    assets: { id: string; assetCode: string; name: string; status: string }[];
    workOrderMode: PpmWorkOrderMode;
    assignmentMode: PpmAssignmentMode;
    assignees: { id: string; name: string; employeeId: string }[];
    skill: string | null;
    estimatedMinutes: number | null;
    frequencyUnit: FrequencyUnit;
    interval: number;
    frequencyLabel: string;
    startDate: string;
    endDate: string | null;
    leadDays: number;
    needsAppointment: boolean;
    nextDueDate: string;
    nextCreateOn: string;
    status: PpmStatus;
    ended: boolean;
    pausedAt: string | null;
    lastRunAt: string | null;
    lastRunNote: string | null;
    overdue: boolean;
    upcomingDue: string | null;
    dueThisWeek: boolean;
    tasks: { id: string; title: string }[];
    taskCount: number;
    workOrderCount: number;
    openWorkOrders: number;
    createdAt: string;
    updatedAt: string;
};

// GET /ppm/:id adds these
type ApiPlanDetail = ApiPlan & {
    today: string;
    createdByName: string | null;
    pausedByName: string | null;
    nextDueDates: string[];
    completionRate: number | null;
    onTimeRate: number | null;
    countedWorkOrders: number;
    doneWorkOrders: number;
    history: {
        id: string;
        woNumber: string;
        title: string;
        status: WorkOrderStatus;
        dueDate: string | null;
        completedAt: string | null;
        ppmPreviousOpen: boolean;
        assetCode: string | null;
        assetCount: number;
        onTime: boolean | null;
        overdue: boolean;
    }[];
};

type ApiFormOptions = Omit<PpmFormOptions, "levels" | "units" | "pmCategories" | "workOrderCategories"> & {
    levels: { id: string; buildingId: string; code: string; name: string; sortOrder: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA"; type: string }[];
    pmCategories: { id: string; name: string; color: string }[];
    workOrderCategories: { id: string; name: string; color: string }[];
};

// null → undefined; timestamp → "YYYY-MM-DD"
const opt = <T,>(v: T | null) => v ?? undefined;
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : undefined);

// API plan → front-end PpmPlan
function toPlan(p: ApiPlan): PpmPlan {
    return {
        ...p,
        description: opt(p.description),
        categoryColor: p.categoryColor as CategoryColor,
        workOrderCategoryId: opt(p.workOrderCategoryId),
        workOrderCategoryName: opt(p.workOrderCategoryName),
        priority: opt(p.priority),
        levelId: opt(p.levelId),
        levelName: opt(p.levelName),
        unitId: opt(p.unitId),
        unitNumber: opt(p.unitNumber),
        skill: opt(p.skill),
        estimatedMinutes: opt(p.estimatedMinutes),
        startDate: p.startDate.slice(0, 10),
        endDate: day(p.endDate),
        nextDueDate: p.nextDueDate.slice(0, 10),
        nextCreateOn: p.nextCreateOn.slice(0, 10),
        pausedAt: opt(p.pausedAt),
        lastRunAt: opt(p.lastRunAt),
        lastRunNote: opt(p.lastRunNote),
        upcomingDue: day(p.upcomingDue),
    };
}

// Plans in the user's scope (optionally of one asset: asset detail page)
export async function getPpmPlans(filter: { assetId?: string; due?: "week" } = {}): Promise<PpmList> {
    const query = apiQuery(filter);
    const res = await apiGet<{ today: string; allowAsOf: boolean; plans: ApiPlan[] }>(`/ppm${query}`);
    return { today: res?.today ?? "", allowAsOf: res?.allowAsOf ?? false, plans: (res?.plans ?? []).map(toPlan) };
}

// One plan with its history and rates; undefined → 404 page (missing or outside the scope)
export async function getPpmPlan(id: string): Promise<PpmPlanDetail | undefined> {
    const p = await apiGet<ApiPlanDetail>(`/ppm/${id}`);
    if (!p) return undefined;
    return {
        ...toPlan(p),
        today: p.today,
        createdByName: opt(p.createdByName),
        pausedByName: opt(p.pausedByName),
        nextDueDates: p.nextDueDates,
        completionRate: p.completionRate,
        onTimeRate: p.onTimeRate,
        countedWorkOrders: p.countedWorkOrders,
        doneWorkOrders: p.doneWorkOrders,
        history: p.history.map(
            (w): PpmHistoryRow => ({
                ...w,
                dueDate: day(w.dueDate),
                completedAt: opt(w.completedAt),
                assetCode: opt(w.assetCode),
            })
        ),
    };
}

// Lists for the Add / Edit form (scoped by the API)
export async function getPpmFormOptions(): Promise<PpmFormOptions | undefined> {
    const o = await apiGet<ApiFormOptions>("/ppm/form-options");
    if (!o) return undefined;
    return {
        ...o,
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
        pmCategories: o.pmCategories.map((c) => ({ ...c, color: c.color as CategoryColor })),
        workOrderCategories: o.workOrderCategories.map((c) => ({ ...c, color: c.color as CategoryColor })),
    };
}
