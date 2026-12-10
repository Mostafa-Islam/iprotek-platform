/**
 * File: features/maintenance/work-requests/payload.ts
 * Purpose: Work-request form values ↔ API body, and request → Add Work Order form values (Convert).
 *          workRequestPresetFor(): "Report an issue" on an asset page (Step 30) → place + text pre-filled.
 */
import type { WorkOrderFormValues } from "../work-orders/schema";
import { emptyWorkOrderValues } from "../work-orders/payload";
import type { WorkOrderPriority } from "../work-orders/types";
import type { WorkRequestFormValues } from "./schema";
import type { WorkRequest, WorkRequestFormOptions } from "./types";

// What POST / PATCH /work-requests receive
export type WorkRequestPayload = {
    title: string;
    description: string;
    categoryId: string | null;
    priority: WorkOrderPriority | null;
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
};

export function toWorkRequestPayload(v: WorkRequestFormValues): WorkRequestPayload {
    return {
        title: v.title,
        description: v.description,
        categoryId: v.categoryId || null,
        priority: v.priority || null,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.levelId && v.unitId ? v.unitId : null, // a unit always goes with its level
    };
}

// Start values of the Send form (a resident: their own unit)
export function emptyWorkRequestValues(defaults?: { buildingId: string; levelId: string; unitId: string } | null, preset?: WorkRequestPreset): WorkRequestFormValues {
    return {
        title: preset?.title ?? "",
        description: preset?.description ?? "",
        categoryId: "",
        priority: "",
        buildingId: preset?.place?.buildingId ?? defaults?.buildingId ?? "",
        levelId: preset?.place ? (preset.place.levelId ?? "") : (defaults?.levelId ?? ""),
        unitId: preset?.place ? (preset.place.unitId ?? "") : (defaults?.unitId ?? ""),
    };
}

// "Report an issue" on an asset (Step 30): its place + a first line naming the asset.
// The place is kept only when the requester's own place lists (form-options) contain it — otherwise their default.
export type WorkRequestPreset = {
    title?: string;
    description?: string;
    place?: { buildingId: string; levelId?: string; unitId?: string };
};

// Asset → preset, checked against the places this requester may use
export function workRequestPresetFor(
    asset: { assetCode: string; name: string; buildingId: string; levelId?: string; unitId?: string },
    options: WorkRequestFormOptions,
): WorkRequestPreset {
    const placeOk =
        options.buildings.some((b) => b.id === asset.buildingId) &&
        (!asset.levelId || options.levels.some((l) => l.id === asset.levelId)) &&
        (!asset.unitId || options.units.some((u) => u.id === asset.unitId));
    return {
        title: `Issue with ${asset.name}`.slice(0, 150),
        description: `Asset ${asset.assetCode} – ${asset.name}\n`,
        place: placeOk ? { buildingId: asset.buildingId, levelId: asset.levelId, unitId: asset.unitId } : undefined,
    };
}

// Existing request → Edit form values
export function toWorkRequestFormValues(r: WorkRequest): WorkRequestFormValues {
    return {
        title: r.title,
        description: r.description,
        categoryId: r.categoryId ?? "",
        priority: r.priority ?? "",
        buildingId: r.buildingId,
        levelId: r.levelId ?? "",
        unitId: r.unitId ?? "",
    };
}

// Convert: the Add Work Order form starts with the request's data and its requester
export function workOrderValuesFromRequest(r: WorkRequest): WorkOrderFormValues {
    return {
        ...emptyWorkOrderValues({ buildingId: r.buildingId, levelId: r.levelId, unitId: r.unitId }),
        title: r.title,
        description: `${r.description}\n\n(From request ${r.requestNumber} by ${r.requesterName})`,
        categoryId: r.categoryId ?? "",
        priority: r.priority ?? "",
        // A resident → linked as the requester; anyone else → their name typed in
        requesterType: r.requesterResidentId ? "resident" : "name",
        requesterResidentId: r.requesterResidentId ?? "",
        requesterName: r.requesterResidentId ? "" : r.requesterName,
    };
}
