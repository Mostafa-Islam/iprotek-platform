"use server";
/**
 * File: features/locations/actions.ts
 * Purpose: Server Actions for Locations — called from client forms,
 *          run on the server, send the data to the NestJS API.
 */
import { revalidatePath } from "next/cache";
import { apiPost, type ApiResult, apiSend } from "@/lib/api";
import type { CreateBuildingPayload, CreateLevelPayload, CreateUnitsPayload, UpdateBuildingPayload, UpdateUnitPayload } from "./payload";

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

// ---------- Levels ----------
// Every write reloads all Locations pages (lists, building detail, unit detail): counts change everywhere

// Creates a level with its units (codes and numbers built in payload.ts)
export async function createLevel(payload: CreateLevelPayload): Promise<ApiResult<{ id: string }>> {
    const result = await apiSend<{ id: string }>("POST", "/levels", payload);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}

// Renames a level (code and order can't change)
export async function updateLevel(id: string, name: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/levels/${id}`, { name });
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}

// Deletes a level with its units (the API refuses if any unit is occupied)
export async function deleteLevel(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/levels/${id}`);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}

// ---------- Units ----------

// Creates many units at once (Add Unit bulk form)
export async function createUnits(payload: CreateUnitsPayload): Promise<ApiResult<{ count: number }>> {
    const result = await apiSend<{ count: number }>("POST", "/units", payload);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}

// Saves the Edit Unit form (number, type, area)
export async function updateUnit(id: string, payload: UpdateUnitPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/units/${id}`, payload);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}

// Deletes one unit (the API refuses if it is occupied)
export async function deleteUnit(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/units/${id}`);
    if (result.ok) revalidatePath("/locations", "layout");
    return result;
}
