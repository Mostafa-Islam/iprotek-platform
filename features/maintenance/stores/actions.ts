"use server";
/**
 * File: features/maintenance/stores/actions.ts
 * Purpose: Server Actions for stores (Settings → Stores) — create, edit, delete.
 *          Store names show on the parts pages, so those are reloaded too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { StorePayload } from "./schema";

// Pages that show stores
function refresh() {
    revalidatePath("/settings/stores");
    revalidatePath("/parts", "layout");
}

export async function createStore(payload: StorePayload): Promise<ApiResult<{ id: string; name: string }>> {
    const result = await apiSend<{ id: string; name: string }>("POST", "/stores", payload);
    if (result.ok) refresh();
    return result;
}

export async function updateStore(id: string, payload: StorePayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/stores/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// 409 when the store has stock movements (deactivate it instead)
export async function deleteStore(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/stores/${id}`);
    if (result.ok) refresh();
    return result;
}
