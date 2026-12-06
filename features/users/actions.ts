"use server";
/**
 * File: features/users/actions.ts
 * Purpose: Server Actions for users (residents) — send the form data to the NestJS API.
 *          Every change can flip a unit between occupied and vacant, so the Locations pages
 *          are reloaded too (lists, building detail, unit detail).
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { ResidentPayload } from "./payload";

// Pages that show residents or occupancy
function refresh() {
    revalidatePath("/users");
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
