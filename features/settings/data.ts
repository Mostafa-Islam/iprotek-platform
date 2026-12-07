/**
 * File: features/settings/data.ts
 * Purpose: Reads one company setting from the NestJS API (defaults + saved values).
 *          403 without "settings.view" → "No access" page (apiGet calls forbidden()).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { SettingValues } from "./schema";
import type { SettingKey, SettingResult } from "./types";

// GET /settings/:key; undefined only if the key doesn't exist (404)
export async function getSetting<K extends SettingKey>(key: K): Promise<SettingResult<SettingValues[K]> | undefined> {
    return apiGet<SettingResult<SettingValues[K]>>(`/settings/${key}`);
}
