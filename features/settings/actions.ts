"use server";
/**
 * File: features/settings/actions.ts
 * Purpose: Server Action that saves one company setting (PUT /settings/:key, whole value).
 *          The API checks the rules again (400) and the permission (settings.edit).
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { SettingValues } from "./schema";
import type { SettingKey, SettingResult } from "./types";

export async function saveSetting<K extends SettingKey>(key: K, value: SettingValues[K]): Promise<ApiResult<SettingResult<SettingValues[K]>>> {
    const result = await apiSend<SettingResult<SettingValues[K]>>("PUT", `/settings/${key}`, value);
    if (result.ok) revalidatePath("/settings", "layout");
    return result;
}
