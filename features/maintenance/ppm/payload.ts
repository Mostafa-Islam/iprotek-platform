/**
 * File: features/maintenance/ppm/payload.ts
 * Purpose: PPM form values ↔ API body.
 *          - toPpmPayload: form → POST / PATCH /ppm body ("" → null, text numbers → numbers,
 *            preset → unit + interval, assignees only in STAFF mode, skill only in SKILL mode)
 *          - emptyPpmValues (optionally preset to an asset) / toPpmFormValues (edit)
 */
import type { WorkOrderPriority } from "../work-orders/types";
import { frequencyOf, type PpmFormValues } from "./schema";
import { presetOf } from "./tones";
import type { FrequencyUnit, PpmAssignmentMode, PpmPlan, PpmWorkOrderMode } from "./types";

// What POST /ppm and PATCH /ppm/:id receive
export type PpmPayload = {
    title: string;
    description: string | null;
    categoryId: string;
    workOrderCategoryId: string | null;
    priority: WorkOrderPriority | null;
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
    assetIds: string[];
    workOrderMode: PpmWorkOrderMode;
    assignmentMode: PpmAssignmentMode;
    assigneeIds: string[];
    skill: string | null;
    estimatedMinutes: number | null;
    tasks: string[];
    frequencyUnit: FrequencyUnit;
    interval: number;
    startDate: string;
    endDate: string | null;
    leadDays: number;
    needsAppointment: boolean;
};

// Form values → API body
export function toPpmPayload(v: PpmFormValues): PpmPayload {
    const { unit, interval } = frequencyOf(v);
    return {
        title: v.title,
        description: v.description || null,
        categoryId: v.categoryId,
        workOrderCategoryId: v.workOrderCategoryId || null,
        priority: v.priority || null,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.levelId && v.unitId ? v.unitId : null, // a unit always goes with its level
        assetIds: v.assetIds,
        workOrderMode: v.workOrderMode,
        assignmentMode: v.assignmentMode,
        assigneeIds: v.assignmentMode === "STAFF" ? v.assigneeIds : [],
        skill: v.assignmentMode === "SKILL" ? v.skill || null : null,
        estimatedMinutes: v.estimatedMinutes ? Number(v.estimatedMinutes) : null,
        tasks: v.tasks.map((t) => t.title.trim()).filter(Boolean),
        frequencyUnit: unit,
        interval,
        startDate: v.startDate,
        endDate: v.endDate || null,
        leadDays: Number(v.leadDays),
        needsAppointment: v.needsAppointment && !!v.levelId && !!v.unitId, // unit plans only (the API checks the unit is not a common area)
    };
}

// A place / asset chosen in advance (Add from the asset page)
export type PpmPreset = { buildingId: string; levelId?: string; unitId?: string; assetId?: string };

// Start values of the Add form (monthly from today, created 3 days before)
export function emptyPpmValues(today: string, preset?: PpmPreset): PpmFormValues {
    return {
        title: "",
        description: "",
        categoryId: "",
        workOrderCategoryId: "",
        priority: "MEDIUM",
        buildingId: preset?.buildingId ?? "",
        levelId: preset?.levelId ?? "",
        unitId: preset?.unitId ?? "",
        assetIds: preset?.assetId ? [preset.assetId] : [],
        workOrderMode: "PER_ASSET",
        assignmentMode: "STAFF",
        assigneeIds: [],
        skill: "",
        estimatedMinutes: "",
        tasks: [{ title: "" }],
        preset: "monthly",
        customUnit: "DAY",
        interval: "1",
        startDate: today,
        endDate: "",
        leadDays: "3",
        needsAppointment: false,
    };
}

// Existing plan → Edit form values
export function toPpmFormValues(p: PpmPlan): PpmFormValues {
    const preset = presetOf(p.frequencyUnit, p.interval);
    return {
        title: p.title,
        description: p.description ?? "",
        categoryId: p.categoryId,
        workOrderCategoryId: p.workOrderCategoryId ?? "",
        priority: p.priority ?? "",
        buildingId: p.buildingId,
        levelId: p.levelId ?? "",
        unitId: p.unitId ?? "",
        assetIds: p.assets.map((a) => a.id),
        workOrderMode: p.workOrderMode,
        assignmentMode: p.assignmentMode,
        assigneeIds: p.assignees.map((a) => a.id),
        skill: p.skill ?? "",
        estimatedMinutes: p.estimatedMinutes ? String(p.estimatedMinutes) : "",
        tasks: p.tasks.map((t) => ({ title: t.title })),
        preset,
        customUnit: p.frequencyUnit === "YEAR" ? "MONTH" : p.frequencyUnit,
        // Years outside the presets ("every 2 years") are shown as months
        interval: String(p.frequencyUnit === "YEAR" && preset === "custom" ? p.interval * 12 : p.interval),
        startDate: p.startDate,
        endDate: p.endDate ?? "",
        leadDays: String(p.leadDays),
        needsAppointment: p.needsAppointment,
    };
}
