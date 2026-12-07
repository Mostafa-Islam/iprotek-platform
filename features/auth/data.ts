/**
 * File: features/auth/data.ts
 * Purpose: Reads the logged-in user (with role + permissions) from the API.
 *          cache() = one API call per page request, even if many components ask.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import { DEFAULT_TIME_ZONE } from "@/lib/format";

import type { CurrentUser } from "./types";

// The type lives in types.ts (client components import it from there); re-exported for server code
export type { CurrentUser };

export const getCurrentUser = cache(async (): Promise<CurrentUser | undefined> => {
    return apiGet<CurrentUser>("/auth/me");
});

// Company time zone for server components ("Asia/Qatar" when unknown)
export async function getTimeZone(): Promise<string> {
    return (await getCurrentUser())?.company?.timeZone ?? DEFAULT_TIME_ZONE;
}

// true if the user's role has this permission ("*" = everything)
export function userCan(user: CurrentUser | undefined, permission: string): boolean {
    const permissions = user?.role?.permissions ?? [];
    return permissions.includes("*") || permissions.includes(permission);
}
// Who an activation link belongs to (undefined = invalid or expired link)
export async function getActivation(token: string): Promise<{ name: string; email: string } | undefined> {
    return apiGet<{ name: string; email: string }>(`/auth/activate/${encodeURIComponent(token)}`);
}