"use server";
/**
 * File: features/maintenance/dlp-periods/actions.ts
 * Purpose: Server Actions for DLP periods — create, edit, close (final certificate / retention released),
 *          activate again, delete. The API checks every rule (scope, contractor, open defects → 409).
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { DlpPeriodPayload } from "./payload";

// Pages that show periods (defects show their period; the dashboard shows "DLP ending")
function refresh() {
    revalidatePath("/dlp-periods", "layout");
    revalidatePath("/defects", "layout");
    revalidatePath("/dashboard");
}

export async function createDlpPeriod(payload: DlpPeriodPayload): Promise<ApiResult<{ id: string; code: string }>> {
    const result = await apiSend<{ id: string; code: string }>("POST", "/dlp-periods", payload);
    if (result.ok) refresh();
    return result;
}

export async function updateDlpPeriod(id: string, payload: DlpPeriodPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/dlp-periods/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Not while its defects are still open (409 with the codes)
export async function closeDlpPeriod(id: string, note: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/dlp-periods/${id}/close`, { note: note || null });
    if (result.ok) refresh();
    return result;
}

export async function activateDlpPeriod(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/dlp-periods/${id}/activate`);
    if (result.ok) refresh();
    return result;
}

// Only without defects (409 → close it instead)
export async function deleteDlpPeriod(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/dlp-periods/${id}`);
    if (result.ok) refresh();
    return result;
}
