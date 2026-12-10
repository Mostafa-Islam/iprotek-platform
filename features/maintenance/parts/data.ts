/**
 * File: features/maintenance/parts/data.ts
 * Purpose: Reads spare parts from the NestJS API: list + stats, one part (stock per store, movements,
 *          work orders), the form lists, and the parts used on an asset's work orders.
 *          The API already sends numbers (not Decimal strings); here only null → undefined.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { CategoryColor } from "../types";
import type { Part, PartDetail, PartFormOptions, PartMovement, PartStats, PartUsageLine, StockStatus } from "./types";

// GET /parts → one row (same field names as Part, with nulls)
type ApiPart = Omit<Part, "partNumber" | "brand" | "notes" | "defaultVendor" | "categoryColor"> & {
    partNumber: string | null;
    brand: string | null;
    notes: string | null;
    categoryColor: string;
    defaultVendor: Part["defaultVendor"] | null;
};
type ApiMovement = Omit<PartMovement, "unitCost" | "reference" | "note" | "toStoreName" | "vendor" | "workOrder"> & {
    unitCost: number | null;
    reference: string | null;
    note: string | null;
    toStoreName: string | null;
    vendor: { id: string; name: string } | null;
    workOrder: { id: string; woNumber: string } | null;
};
type ApiPartDetail = ApiPart & { movements: ApiMovement[]; workOrderLines: PartUsageLine[] };

// API row → front-end Part
function toPart(p: ApiPart): Part {
    return {
        ...p,
        partNumber: p.partNumber ?? undefined,
        brand: p.brand ?? undefined,
        notes: p.notes ?? undefined,
        categoryColor: p.categoryColor as CategoryColor,
        defaultVendor: p.defaultVendor ?? undefined,
    };
}

// All parts + the 4 stats; optionally only those compatible with one asset (asset page)
export async function getParts(filter: { assetId?: string; stock?: StockStatus[] } = {}): Promise<{ stats: PartStats; parts: Part[] }> {
    const query = apiQuery(filter);
    const res = await apiGet<{ stats: PartStats; parts: ApiPart[] }>(`/parts${query}`);
    return { stats: res?.stats ?? { total: 0, inactive: 0, low: 0, out: 0, stockValue: 0 }, parts: (res?.parts ?? []).map(toPart) };
}

// One part with its history; undefined → 404 page
export async function getPart(id: string): Promise<PartDetail | undefined> {
    const p = await apiGet<ApiPartDetail>(`/parts/${id}`);
    if (!p) return undefined;
    return {
        ...toPart(p),
        movements: p.movements.map((m) => ({
            ...m,
            unitCost: m.unitCost ?? undefined,
            reference: m.reference ?? undefined,
            note: m.note ?? undefined,
            toStoreName: m.toStoreName ?? undefined,
            vendor: m.vendor ?? undefined,
            workOrder: m.workOrder ?? undefined,
        })),
        workOrderLines: p.workOrderLines,
    };
}

// Lists for the part form and the stock dialogs
export async function getPartFormOptions(): Promise<PartFormOptions> {
    const o = await apiGet<PartFormOptions>("/parts/form-options");
    return o ?? { categories: [], vendors: [], stores: [], assets: [] };
}

// Asset page: parts used on the asset's work orders (inside the user's work-order scope)
export async function getPartUsage(assetId: string): Promise<PartUsageLine[]> {
    return (await apiGet<PartUsageLine[]>(`/parts/usage?assetId=${assetId}`)) ?? [];
}
