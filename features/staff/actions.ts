"use server";
/**
 * File: features/staff/actions.ts
 * Purpose: Server Actions for staff — send the form data to the NestJS API.
 */
import { revalidatePath } from "next/cache";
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

// Activate / deactivate
export async function setStaffStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/staff/${id}/status`, { status });
    if (result.ok) revalidatePath("/staff");
    return result;
}

// Deletes a staff member
export async function deleteStaff(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/staff/${id}`);
    if (result.ok) revalidatePath("/staff");
    return result;
}
