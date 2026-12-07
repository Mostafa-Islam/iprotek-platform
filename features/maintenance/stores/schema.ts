/**
 * File: features/maintenance/stores/schema.ts
 * Purpose: Zod rules for the Add / Edit Store form (same as the API's store.schema.ts) + the payload helpers.
 *          The place is optional; when a building is chosen, level and unit follow the usual picker rules.
 */
import { z } from "zod";
import type { Store } from "./types";

export const storeFormSchema = z.object({
    name: z.string().trim().min(2, "Enter the store name").max(60, "Maximum 60 characters"),
    buildingId: z.string(),
    levelId: z.string(),
    unitId: z.string(),
    notes: z.string().trim().max(500, "Maximum 500 characters"),
    status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type StoreFormValues = z.infer<typeof storeFormSchema>;

// What POST /stores and PATCH /stores/:id receive
export type StorePayload = { name: string; buildingId: string | null; levelId: string | null; unitId: string | null; notes: string | null; status: "ACTIVE" | "INACTIVE" };

// Form values → API body ("" → null; a unit always goes with its level)
export const toStorePayload = (v: StoreFormValues): StorePayload => ({
    name: v.name,
    buildingId: v.buildingId || null,
    levelId: v.buildingId && v.levelId ? v.levelId : null,
    unitId: v.buildingId && v.levelId && v.unitId ? v.unitId : null,
    notes: v.notes || null,
    status: v.status,
});

// Store → Edit form values (or the empty Add form)
export const toStoreFormValues = (s?: Store): StoreFormValues => ({
    name: s?.name ?? "",
    buildingId: s?.buildingId ?? "",
    levelId: s?.levelId ?? "",
    unitId: s?.unitId ?? "",
    notes: s?.notes ?? "",
    status: s?.status ?? "ACTIVE",
});
