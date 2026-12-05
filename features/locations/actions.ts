"use server";
/**
 * File: features/locations/actions.ts
 * Purpose: Server Actions for Locations — called from client forms,
 *          run on the server, send the data to the NestJS API.
 */
import { revalidatePath } from "next/cache";
import { apiPost, type ApiResult, apiSend } from "@/lib/api";
import type { CreateBuildingPayload, UpdateBuildingPayload } from "./payload";

// Creates a building with its levels and units, then refreshes the lists
export async function createBuilding(payload: CreateBuildingPayload): Promise<ApiResult<{ id: string }>> {
    const result = await apiPost<{ id: string }>("/buildings", payload);

    // New data → reload the Locations pages
    if (result.ok) revalidatePath("/locations", "layout");

    return result;
}

// Saves the Edit Building form (name, type, status, address, GPS)
export async function updateBuilding(id: string, payload: UpdateBuildingPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/buildings/${id}`, payload);

    // Building names and status are shown on every Locations page (lists, detail, levels, units)
    if (result.ok) revalidatePath("/locations", "layout");

    return result;
}

// Deletes a building with all its levels and units
export async function deleteBuilding(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/buildings/${id}`);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}