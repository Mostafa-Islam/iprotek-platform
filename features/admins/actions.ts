"use server";
/**
 * File: features/admins/actions.ts
 * Purpose: Server Actions for admins — create, edit and the ⋯ menu actions.
 */
import { revalidatePath } from "next/cache";
import { apiPost, apiSend, type ApiResult } from "@/lib/api";
import type { AdminFormValues } from "./schema";

// Front-end address, used to build the activation link
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

// Form values → API body: join the phone parts, drop UI-only fields, "" → null (clears the field)
function toApiBody(values: AdminFormValues) {
    const { phoneCode, phone, idType, idNumber, jobTitle, sendActivation: _sendActivation, ...rest } = values;
    return {
        ...rest,
        jobTitle: jobTitle || null,
        phone: `${phoneCode} ${phone}`,
        idType: idType || null,
        idNumber: idNumber || null,
    };
}

// Creates an admin (status "pending" until they set a password), then refreshes the lists.
// Returns the activation link to share with the new admin (email sending comes later).
export async function createAdmin(values: AdminFormValues): Promise<ApiResult<{ id: string; activationUrl: string }>> {
    const result = await apiPost<{ id: string; activationToken: string }>("/admins", toApiBody(values));

    if (!result.ok) return result;

    revalidatePath("/admins");
    revalidatePath("/roles"); // admin counts per role change

    // The token is only sent once, here — the database keeps just its hash
    const activationUrl = `${APP_URL}/activate?token=${result.data.activationToken}`;
    return { ok: true, data: { id: result.data.id, activationUrl } };
}

// Saves the Edit Admin form
export async function updateAdmin(id: string, values: AdminFormValues): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/admins/${id}`, toApiBody(values));
    if (result.ok) {
        revalidatePath("/admins");
        revalidatePath("/roles"); // the admin may have moved to another role
    }
    return result;
}

// ---------- Row actions (⋯ menu) ----------

// New activation link for a pending admin (the old one stops working)
export async function resendActivation(id: string): Promise<ApiResult<{ activationUrl: string }>> {
    const result = await apiPost<{ activationToken: string }>(`/admins/${id}/resend-activation`, {});
    if (!result.ok) return result;
    return { ok: true, data: { activationUrl: `${APP_URL}/activate?token=${result.data.activationToken}` } };
}

// Activate / deactivate an admin (inactive = can't log in)
export async function setAdminStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/admins/${id}/status`, { status });
    if (result.ok) revalidatePath("/admins");
    return result;
}

// Delete an admin for good
export async function deleteAdmin(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/admins/${id}`);
    if (result.ok) {
        revalidatePath("/admins");
        revalidatePath("/roles"); // admin counts per role change
    }
    return result;
}