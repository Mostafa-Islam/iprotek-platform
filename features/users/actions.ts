"use server";
/**
 * File: features/users/actions.ts
 * Purpose: Server Actions for users (residents) — send the form data to the NestJS API.
 *          Every change can flip a unit between occupied and vacant, so the Locations pages
 *          are reloaded too (lists, building detail, unit detail).
 */
import { revalidatePath } from "next/cache";
import { activationUrl } from "@/features/auth/activation";
import { type ApiResult, apiSend } from "@/lib/api";
import type { ResidentPayload } from "./payload";

// Pages that show residents or occupancy
function refresh() {
    revalidatePath("/users");
    revalidatePath("/admins"); // deactivate / delete can lock a portal login
    revalidatePath("/locations", "layout");
}

// Adds a resident to a unit
export async function createResident(payload: ResidentPayload): Promise<ApiResult<{ id: string }>> {
    const result = await apiSend<{ id: string }>("POST", "/residents", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit User form (the type can't change)
export async function updateResident(id: string, payload: ResidentPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/residents/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Activate / deactivate (moved out)
export async function setResidentStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/residents/${id}/status`, { status });
    if (result.ok) refresh();
    return result;
}

// Deletes a resident
export async function deleteResident(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/residents/${id}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Portal access (login with the Requester role → work requests) ----------

// Gives a login with this role. activationUrl = null when an old login with a password is simply re-activated.
export async function grantResidentPortalAccess(id: string, roleId: string): Promise<ApiResult<{ activationUrl: string | null }>> {
    const result = await apiSend<{ activationToken: string | null }>("POST", `/residents/${id}/portal-access`, { roleId });
    if (!result.ok) return result;
    revalidatePath("/users");
    revalidatePath("/admins");
    const token = result.data.activationToken;
    return { ok: true, data: { activationUrl: token ? activationUrl(token) : null } };
}

// New link for a login that was never activated (the old link stops working)
export async function resendResidentPortalLink(id: string): Promise<ApiResult<{ activationUrl: string }>> {
    const result = await apiSend<{ activationToken: string }>("POST", `/residents/${id}/portal-access/resend`, {});
    if (!result.ok) return result;
    return { ok: true, data: { activationUrl: activationUrl(result.data.activationToken) } };
}

// The login becomes inactive (kept, so their name stays on their requests)
export async function removeResidentPortalAccess(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/residents/${id}/portal-access`);
    if (result.ok) {
        revalidatePath("/users");
        revalidatePath("/admins");
    }
    return result;
}
