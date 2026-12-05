"use server";
/**
 * File: features/roles/actions.ts
 * Purpose: Server Actions for roles — create, edit and the ⋯ menu actions.
 */
import { revalidatePath } from "next/cache";
import { apiPost, apiSend, type ApiResult } from "@/lib/api";
import type { RoleFormValues } from "./schema";

// Creates a role, then refreshes the Roles and Admins pages
export async function createRole(values: RoleFormValues): Promise<ApiResult<{ id: string }>> {
    const result = await apiPost<{ id: string }>("/roles", values);

    if (result.ok) {
        revalidatePath("/roles");
        revalidatePath("/admins"); // new role appears in the Add Admin form
    }

    return result;
}

// Saves the Edit Role form (name, description, status, scope, permissions)
export async function updateRole(id: string, values: RoleFormValues): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/roles/${id}`, values);
    if (result.ok) {
        revalidatePath("/roles");
        revalidatePath("/admins"); // role names / scopes shown in the admins list
    }
    return result;
}

// ---------- Row actions (⋯ menu) ----------

// Enable / disable a role (disabled = its admins lose all permissions)
export async function setRoleEnabled(id: string, enabled: boolean): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/roles/${id}`, { enabled });
    if (result.ok) {
        revalidatePath("/roles");
        revalidatePath("/admins");
    }
    return result;
}

// Delete a role (the API refuses if admins still use it)
export async function deleteRole(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/roles/${id}`);
    if (result.ok) revalidatePath("/roles");
    return result;
}