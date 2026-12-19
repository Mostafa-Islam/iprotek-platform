/**
 * File: features/settings/data.ts
 * Purpose: Reads one company setting from the NestJS API (defaults + saved values).
 *          403 without "settings.view" → "No access" page (apiGet calls forbidden()).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { AppLook } from "./components/resident-app-card";
import type { SettingValues } from "./schema";
import type { SecretInfo, SettingKey, SettingResult } from "./types";

// Colour and icon of the resident app (Step 44)
export const getAppLook = () => apiGet<AppLook>("/resident-app");

// Which keys of a module are set (Step 44) — never their values
export const getSecrets = async (module: string) => (await apiGet<SecretInfo[]>(`/secrets/${module}`)) ?? [];

// GET /settings/:key; undefined only if the key doesn't exist (404)
export async function getSetting<K extends SettingKey>(key: K): Promise<SettingResult<SettingValues[K]> | undefined> {
    return apiGet<SettingResult<SettingValues[K]>>(`/settings/${key}`);
}
