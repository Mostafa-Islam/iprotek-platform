"use server";
/**
 * File: features/maintenance/ppm/actions.ts
 * Purpose: Server Actions for PPM plans — create, edit, pause / resume, generate now, run the scheduler
 *          (asOf only when the API allows it), delete. Generating makes work orders (and can change asset
 *          statuses later), so the work-order and asset pages are reloaded too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { PpmPayload } from "./payload";

// Pages that show plans or the work orders they make
function refresh() {
    revalidatePath("/ppm", "layout");
    revalidatePath("/work-orders", "layout");
    revalidatePath("/assets", "layout");
}

// New plan (the API gives the next PPM-0000 number and the first due date)
export async function createPpmPlan(payload: PpmPayload): Promise<ApiResult<{ id: string; planNumber: string }>> {
    const result = await apiSend<{ id: string; planNumber: string }>("POST", "/ppm", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit form (existing work orders are not changed)
export async function updatePpmPlan(id: string, payload: PpmPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/ppm/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Pause: no new work orders
export async function pausePpmPlan(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/ppm/${id}/pause`);
    if (result.ok) refresh();
    return result;
}

// Resume: next due date from today on
export async function resumePpmPlan(id: string): Promise<ApiResult<{ nextDueDate: string }>> {
    const result = await apiSend<{ nextDueDate: string }>("POST", `/ppm/${id}/resume`);
    if (result.ok) refresh();
    return result;
}

// The next due date's work order(s) now; note = what was skipped (e.g. an out-of-service asset)
export async function generatePpmNow(id: string): Promise<ApiResult<{ workOrders: string[]; note: string | null; nextDueDate: string }>> {
    const result = await apiSend<{ workOrders: string[]; note: string | null; nextDueDate: string }>("POST", `/ppm/${id}/generate`);
    if (result.ok) refresh();
    return result;
}

// Runs the scheduler now; asOf = "as if today were" (only when the API has PPM_ALLOW_ASOF=true)
export async function runPpmScheduler(asOf?: string): Promise<ApiResult<{ asOf: string; plans: number; workOrders: string[] }>> {
    const result = await apiSend<{ asOf: string; plans: number; workOrders: string[] }>("POST", "/ppm/run", asOf ? { asOf } : {});
    if (result.ok) refresh();
    return result;
}

// Only plans without work orders (API → 409 "pause it instead")
export async function deletePpmPlan(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/ppm/${id}`);
    if (result.ok) refresh();
    return result;
}
