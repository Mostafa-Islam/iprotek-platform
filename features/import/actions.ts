"use server";
/**
 * File: features/import/actions.ts
 * Purpose: Server Actions for bulk import:
 *          previewImport → uploads the .xlsx (multipart "file") → every row checked, nothing saved yet;
 *          commitImport  → imports the previewed rows ("all" or "valid-only") and reloads the pages that list them.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import { IMPORT_ENTITY_INFO } from "./entities";
import { IMPORT_ENTITY_KEYS, type ImportEntityKey, type ImportJob } from "./types";

// The form holds one field "file" (the browser's File)
export async function previewImport(entity: ImportEntityKey, form: FormData): Promise<ApiResult<ImportJob>> {
    if (!IMPORT_ENTITY_KEYS.includes(entity)) return { ok: false, error: "Unknown import type" };
    const result = await apiSendForm<ImportJob>(`/import/${entity}/preview`, form, "The file is too large — at most 5 MB");
    if (result.ok) revalidatePath("/settings/import");
    return result;
}

// Imports a preview; the entity's list (and pages showing it) are reloaded
export async function commitImport(id: string, mode: "all" | "valid-only"): Promise<ApiResult<ImportJob>> {
    const result = await apiSend<ImportJob>("POST", `/import/jobs/${encodeURIComponent(id)}/commit`, { mode });
    revalidatePath("/settings/import"); // history: IMPORTED, or FAILED when a row fails now
    if (result.ok) {
        const info = IMPORT_ENTITY_INFO[result.data.entity];
        revalidatePath(info.listHref, "layout");
        if (result.data.entity === "units") revalidatePath("/locations", "layout"); // levels, buildings (counts)
        if (result.data.entity === "residents") revalidatePath("/locations", "layout"); // occupancy
        if (result.data.entity === "parts") revalidatePath("/settings/stores"); // stock value per store
    }
    return result;
}
