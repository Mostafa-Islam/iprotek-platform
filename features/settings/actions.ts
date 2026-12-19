"use server";
/**
 * File: features/settings/actions.ts
 * Purpose: Server Action that saves one company setting (PUT /settings/:key, whole value).
 *          The API checks the rules again (400) and the permission (settings.edit).
 *          Step 41: upload / remove the company logo.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { SettingValues } from "./schema";
import type { SettingKey, SettingResult } from "./types";

export async function saveSetting<K extends SettingKey>(key: K, value: SettingValues[K]): Promise<ApiResult<SettingResult<SettingValues[K]>>> {
    const result = await apiSend<SettingResult<SettingValues[K]>>("PUT", `/settings/${key}`, value);
    if (result.ok) revalidatePath("/settings", "layout");
    return result;
}

// Look of the resident app (Step 44): null = iProtek blue; the icon = a square PNG
export async function saveAppColor(color: string | null): Promise<ApiResult<unknown>> {
    const result = await apiSend("PUT", "/resident-app", { color });
    if (result.ok) revalidatePath("/settings/resident-app");
    return result;
}

export async function uploadAppIcon(form: FormData): Promise<ApiResult<unknown>> {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    const result = await apiSendForm("/resident-app/icon", body, "The icon is too large — at most 1 MB");
    if (result.ok) revalidatePath("/settings/resident-app");
    return result;
}

export async function removeAppIcon(): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", "/resident-app/icon");
    if (result.ok) revalidatePath("/settings/resident-app");
    return result;
}

// A key of an external service (Step 44): stored encrypted, never sent back
export async function saveSecret(name: string, value: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("PUT", `/secrets/${encodeURIComponent(name)}`, { value });
    if (result.ok) revalidatePath("/settings", "layout");
    return result;
}

export async function removeSecret(name: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/secrets/${encodeURIComponent(name)}`);
    if (result.ok) revalidatePath("/settings", "layout");
    return result;
}

// The logo (multipart "file"): PNG / JPG, at most 1 MB — the API checks the bytes
export async function uploadLogo(form: FormData): Promise<ApiResult<unknown>> {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    return apiSendForm("/company-logo", body, "The logo is too large — at most 1 MB");
}

export async function removeLogo(): Promise<ApiResult<unknown>> {
    return apiSend("DELETE", "/company-logo");
}
