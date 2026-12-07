"use server";
/**
 * File: features/maintenance/vendors/actions.ts
 * Purpose: Server Actions for vendors — create, edit, activate / deactivate, delete.
 *          Vendor names also show on work orders and parts, so those pages are reloaded too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { VendorPayload } from "./payload";

// Pages that show vendors
function refresh() {
    revalidatePath("/vendors");
    revalidatePath("/work-orders", "layout");
    revalidatePath("/parts", "layout");
}

// New vendor (the API gives the next VEN-0000 code)
export async function createVendor(payload: VendorPayload): Promise<ApiResult<{ id: string; vendorCode: string; name: string }>> {
    const result = await apiSend<{ id: string; vendorCode: string; name: string }>("POST", "/vendors", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit Vendor form
export async function updateVendor(id: string, payload: VendorPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/vendors/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Activate / deactivate (inactive = not offered for new work orders and receipts)
export async function setVendorStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/vendors/${id}/status`, { status });
    if (result.ok) refresh();
    return result;
}

// Deletes a vendor (409 while parts, receipts or work orders use it)
export async function deleteVendor(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/vendors/${id}`);
    if (result.ok) refresh();
    return result;
}
