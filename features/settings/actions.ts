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
