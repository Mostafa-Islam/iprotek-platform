/**
 * File: features/maintenance/data.ts
 * Purpose: Data access for categories (4 types) and assets from the NestJS API,
 *          with the adapters API row → front-end types.
 *          Warranty days / state / alert come from the API (asset-rules.ts, the company's "today") — no rule here.
 *          QR labels (Step 30): code → id (scan link), label rows, cost summary.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { Asset, AssetCosts, AssetCriticality, AssetFile, AssetLabel, AssetStatus, Category, CategoryColor, CategoryType, WarrantyState } from "./types";

// GET /categories → one row
type ApiCategory = {
    id: string;
    type: CategoryType;
    name: string;
    code: string;
    description: string | null;
    color: string;
    usedBy: number;
};

// GET /assets → one row
type ApiAsset = {
    id: string;
    assetCode: string;
    name: string;
    categoryId: string;
    categoryName: string;
    categoryColor: string;
    buildingId: string;
    buildingName: string;
    levelId: string | null;
    levelName: string | null;
    unitId: string | null;
    unitNumber: string | null;
    brand: string | null;
    model: string | null;
    serialNumber: string | null;
    supplier: string | null;
    purchaseDate: string | null; // "2026-03-01T00:00:00.000Z"
    purchaseCost: string | null; // Decimal arrives as a string
    installDate: string | null;
    warrantyExpiry: string | null;
    warrantyDays: number | null;
    warrantyState: WarrantyState;
    warrantyAlert: "soon" | "expired" | null;
    status: AssetStatus;
    criticality: AssetCriticality;
    notes: string | null;
    mainPhotoId: string | null;
    createdAt: string;
    updatedAt: string;
};

// "2026-03-01T00:00:00.000Z" → "2026-03-01"; null → undefined
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : undefined);

// API row → front-end Category
function toCategory(c: ApiCategory): Category {
    return {
        id: c.id,
        type: c.type,
        name: c.name,
        code: c.code,
        description: c.description ?? undefined,
        color: c.color as CategoryColor,
        usedBy: c.usedBy,
    };
}

// API row → front-end Asset
function toAsset(a: ApiAsset): Asset {
    const warrantyExpiry = day(a.warrantyExpiry);
    return {
        id: a.id,
        assetCode: a.assetCode,
        name: a.name,
        categoryId: a.categoryId,
        categoryName: a.categoryName,
        categoryColor: a.categoryColor as CategoryColor,
        buildingId: a.buildingId,
        buildingName: a.buildingName,
        levelId: a.levelId ?? undefined,
        levelName: a.levelName ?? undefined,
        unitId: a.unitId ?? undefined,
        unitNumber: a.unitNumber ?? undefined,
        brand: a.brand ?? undefined,
        model: a.model ?? undefined,
        serialNumber: a.serialNumber ?? undefined,
        supplier: a.supplier ?? undefined,
        purchaseDate: day(a.purchaseDate),
        purchaseCost: a.purchaseCost === null ? undefined : Number(a.purchaseCost),
        installDate: day(a.installDate),
        warrantyExpiry,
        warrantyDays: a.warrantyDays ?? undefined,
        warrantyState: a.warrantyState,
        warrantyAlert: a.warrantyAlert ?? undefined,
        status: a.status,
        criticality: a.criticality,
        notes: a.notes ?? undefined,
        mainPhotoId: a.mainPhotoId ?? undefined,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
    };
}

// Categories, optionally of one type (with how many records use each)
export async function getCategories(type?: CategoryType): Promise<Category[]> {
    const rows = (await apiGet<ApiCategory[]>(`/categories${type ? `?type=${type}` : ""}`)) ?? [];
    return rows.map(toCategory);
}

// Assets of the company, optionally of one building / unit (building and unit detail pages)
// status / warranty: dashboard links (warranty = the API's warrantyAlert)
export async function getAssets(filter: { buildingId?: string; unitId?: string; status?: AssetStatus; warranty?: "soon" | "expired" } = {}): Promise<Asset[]> {
    const query = apiQuery(filter);

    const rows = (await apiGet<ApiAsset[]>(`/assets${query}`)) ?? [];
    return rows.map(toAsset);
}

// One asset (detail page); undefined → 404 page
export async function getAsset(id: string): Promise<Asset | undefined> {
    const a = await apiGet<ApiAsset>(`/assets/${id}`);
    return a ? toAsset(a) : undefined;
}

// Categories that appear in a list of assets — used for the form when the user
// can't read the category list itself (no "categories.view")
export function categoriesFromAssets(assets: Asset[]): Category[] {
    const byId = new Map<string, Category>();
    for (const a of assets) {
        if (!byId.has(a.categoryId)) {
            byId.set(a.categoryId, { id: a.categoryId, type: "ASSET", name: a.categoryName, code: "", color: a.categoryColor, usedBy: 0 });
        }
    }
    return [...byId.values()].sort((x, y) => x.name.localeCompare(y.name));
}

// Photos + PDF documents of one asset (Step 29). undefined = outside the user's buildings (API 404) — the asset
// page then shows "No access" in the Files tab instead of failing.
export async function getAssetFiles(assetId: string): Promise<AssetFile[] | undefined> {
    return apiGet<AssetFile[]>(`/assets/${assetId}/files`);
}

// ---------- QR labels (Step 30) ----------

// Scan link /a/<code> → the asset id; undefined = unknown / another company's / outside the user's buildings (404)
export async function getAssetIdByCode(code: string): Promise<string | undefined> {
    return (await apiGet<{ id: string }>(`/assets/by-code/${encodeURIComponent(code)}`))?.id;
}

// Label rows in the order asked + how many codes were skipped (not found / outside the scope).
// undefined = the API refused the list (400: no code, a bad code or more than 200)
export async function getAssetLabels(codes: string[]): Promise<{ labels: AssetLabel[]; skipped: number } | undefined> {
    return apiGet<{ labels: AssetLabel[]; skipped: number }>(`/assets/labels?codes=${encodeURIComponent(codes.join(","))}`);
}

// Purchase + maintenance cost of one asset; null = not for this user (the API decides)
export async function getAssetCosts(assetId: string): Promise<AssetCosts | null> {
    return (await apiGet<{ costs: AssetCosts | null }>(`/assets/${assetId}/costs`))?.costs ?? null;
}
