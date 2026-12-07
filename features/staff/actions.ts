"use server";
/**
 * File: features/staff/actions.ts
 * Purpose: Server Actions for staff — send the form data to the NestJS API,
 *          and portal access (a login for the staff member, shown in Admins too).
 */
import { revalidatePath } from "next/cache";
import { activationUrl } from "@/features/auth/activation";
import { type ApiResult, apiSend } from "@/lib/api";
import type { StaffPayload } from "./payload";

// Adds a staff member (the API gives the next EMP-0000 number)
export async function createStaff(payload: StaffPayload): Promise<ApiResult<{ id: string; employeeId: string }>> {
    const result = await apiSend<{ id: string; employeeId: string }>("POST", "/staff", payload);
    if (result.ok) revalidatePath("/staff");
    return result;
}

// Saves the Edit Staff form
export async function updateStaff(id: string, payload: StaffPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/staff/${id}`, payload);
    if (result.ok) revalidatePath("/staff");
    return result;
}

// Activate / deactivate (deactivating also locks their portal login → admins list too)
export async function setStaffStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/staff/${id}/status`, { status });
    if (result.ok) refreshPortal();
    return result;
}

// Deletes a staff member (409 when they have work orders; a login is deactivated)
export async function deleteStaff(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/staff/${id}`);
    if (result.ok) refreshPortal();
    return result;
}

// ---------- Portal access (login) ----------

// Lists that show the login: staff (Portal badge) and admins (Staff badge)
function refreshPortal() {
    revalidatePath("/staff");
    revalidatePath("/admins");
}

// Gives a login with this role. activationUrl = null when an old login with a password is simply re-activated.
export async function grantPortalAccess(id: string, roleId: string): Promise<ApiResult<{ activationUrl: string | null }>> {
    const result = await apiSend<{ activationToken: string | null }>("POST", `/staff/${id}/portal-access`, { roleId });
    if (!result.ok) return result;
    refreshPortal();
    const token = result.data.activationToken;
    return { ok: true, data: { activationUrl: token ? activationUrl(token) : null } };
}

// New link for a login that was never activated (the old link stops working)
export async function resendPortalLink(id: string): Promise<ApiResult<{ activationUrl: string }>> {
    const result = await apiSend<{ activationToken: string }>("POST", `/staff/${id}/portal-access/resend`, {});
    if (!result.ok) return result;
    return { ok: true, data: { activationUrl: activationUrl(result.data.activationToken) } };
}

// The login becomes inactive (kept, so their name stays on work orders)
export async function removePortalAccess(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/staff/${id}/portal-access`);
    if (result.ok) refreshPortal();
    return result;
}

