"use server";
/**
 * File: features/maintenance/parts/actions.ts
 * Purpose: Server Actions for spare parts — catalog (create, edit, activate / deactivate, delete) and
 *          stock (receive, adjust, transfer). Stock shows on the part pages, the stores list and the
 *          asset pages, so those are reloaded.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { PartPayload } from "./payload";

// Pages that show parts or stock
function refresh() {
    revalidatePath("/parts", "layout");
    revalidatePath("/settings/stores");
    revalidatePath("/assets", "layout");
}

export async function createPart(payload: PartPayload): Promise<ApiResult<{ id: string; partCode: string }>> {
    const result = await apiSend<{ id: string; partCode: string }>("POST", "/parts", payload);
    if (result.ok) refresh();
    return result;
}

export async function updatePart(id: string, payload: PartPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/parts/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

export async function setPartStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/parts/${id}/status`, { status });
    if (result.ok) refresh();
    return result;
}

// 409 once the part has stock movements (deactivate instead)
export async function deletePart(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/parts/${id}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Stock (the API answers { message } for the toast) ----------

export type ReceivePayload = { storeId: string; quantity: number; unitCost: number; vendorId: string | null; reference: string | null; note: string | null };
export type AdjustPayload = { storeId: string; newQuantity: number; reason: string };
export type TransferPayload = { fromStoreId: string; toStoreId: string; quantity: number; note: string | null };

// Stock in from a vendor (the part's unit cost becomes this price)
export async function receivePart(id: string, payload: ReceivePayload): Promise<ApiResult<{ message: string }>> {
    const result = await apiSend<{ message: string }>("POST", `/parts/${id}/receive`, payload);
    if (result.ok) refresh();
    return result;
}

// Count correction (reason required)
export async function adjustPart(id: string, payload: AdjustPayload): Promise<ApiResult<{ message: string }>> {
    const result = await apiSend<{ message: string }>("POST", `/parts/${id}/adjust`, payload);
    if (result.ok) refresh();
    return result;
}

// Store to store (409 "Only 3 pcs left in Main Store")
export async function transferPart(id: string, payload: TransferPayload): Promise<ApiResult<{ message: string }>> {
    const result = await apiSend<{ message: string }>("POST", `/parts/${id}/transfer`, payload);
    if (result.ok) refresh();
    return result;
}
