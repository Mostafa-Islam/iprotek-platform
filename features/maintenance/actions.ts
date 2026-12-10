"use server";
/**
 * File: features/maintenance/actions.ts
 * Purpose: Server Actions for assets and categories (4 types) — send the form data to the NestJS API.
 *          Assets also show on the building and unit detail pages, so Locations is reloaded too;
 *          categories are managed in Settings → Categories. Asset files (photos + PDF documents, Step 29):
 *          upload (FormData), set main photo, delete — the main photo shows in the Asset Register too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { AssetPayload, CategoryPayload } from "./payload";

// Pages that show assets or categories: /assets, /assets/[id], building + unit pages, /settings/categories
function refresh() {
    revalidatePath("/assets", "layout");
    revalidatePath("/locations", "layout");
    revalidatePath("/settings", "layout");
}

// ---------- Asset files (photos + PDF documents) ----------

// Uploads the "files" entries of the form; the API decides photo / document by the bytes (400 otherwise)
export async function uploadAssetFiles(assetId: string, form: FormData): Promise<ApiResult<{ count: number }>> {
    const body = new FormData();
    for (const f of form.getAll("files")) if (f instanceof File && f.size > 0) body.append("files", f, f.name);
    const result = await apiSendForm<{ count: number }>(`/assets/${assetId}/files`, body, "A file is too large — photos at most 5 MB, PDFs at most 10 MB");
    if (result.ok) refresh();
    return result;
}

// Makes a photo the asset's main photo (thumbnail in the header and the register)
export async function setAssetMainPhoto(assetId: string, fileId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/assets/${assetId}/files/${fileId}/main`);
    if (result.ok) refresh();
    return result;
}

// Deletes a photo or document (the main photo passes to the oldest photo left)
export async function deleteAssetFile(assetId: string, fileId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/assets/${assetId}/files/${fileId}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Assets ----------

// Adds an asset (the API gives the next AST-00000 code)
export async function createAsset(payload: AssetPayload): Promise<ApiResult<{ id: string; assetCode: string }>> {
    const result = await apiSend<{ id: string; assetCode: string }>("POST", "/assets", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit Asset form (also status and location)
export async function updateAsset(id: string, payload: AssetPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/assets/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

export async function deleteAsset(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/assets/${id}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Categories (asset, part, work order, PM) ----------

export async function createCategory(payload: CategoryPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", "/categories", payload);
    if (result.ok) refresh();
    return result;
}

// Name / description / color (type and code can't change); category names show in the asset lists
export async function updateCategory(id: string, payload: CategoryPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/categories/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Not while records use it (API → 409)
export async function deleteCategory(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/categories/${id}`);
    if (result.ok) refresh();
    return result;
}
