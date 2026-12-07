/**
 * File: features/maintenance/stores/data.ts
 * Purpose: Reads stores and the place-picker lists (GET /stores/form-options) from the NestJS API.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { Store, StoreFormOptions, StoreStatus } from "./types";

// GET /stores → one row
type ApiStore = {
    id: string;
    name: string;
    buildingId: string | null;
    buildingName: string | null;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    notes: string | null;
    status: StoreStatus;
    partCount: number;
    stockValue: number;
    movementCount: number;
};

// GET /stores/form-options
type ApiStoreOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; sortOrder: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA"; type: string }[];
};

// All stores of the company (null → undefined)
export async function getStores(): Promise<Store[]> {
    const rows = (await apiGet<ApiStore[]>("/stores")) ?? [];
    return rows.map((s) => ({
        ...s,
        buildingId: s.buildingId ?? undefined,
        buildingName: s.buildingName ?? undefined,
        levelId: s.levelId ?? undefined,
        levelName: s.levelName ?? undefined,
        unitId: s.unitId ?? undefined,
        unitNumber: s.unitNumber ?? undefined,
        notes: s.notes ?? undefined,
    }));
}

// Lists for the store's place picker (shapes of the shared LocationPicker)
export async function getStoreFormOptions(): Promise<StoreFormOptions> {
    const o = await apiGet<ApiStoreOptions>("/stores/form-options");
    return {
        buildings: o?.buildings ?? [],
        levels: (o?.levels ?? []).map(({ sortOrder, ...l }) => ({ ...l, order: sortOrder })),
        units: (o?.units ?? []).map((u) => ({ id: u.id, levelId: u.levelId, name: u.number, code: u.number, category: u.category === "UNIT" ? "unit" : "area", rawType: u.type })),
    };
}
