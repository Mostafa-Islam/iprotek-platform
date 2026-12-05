/**
 * File: features/auth/data.ts
 * Purpose: Reads the logged-in user (with role + permissions) from the API.
 *          cache() = one API call per page request, even if many components ask.
 */
import { cache } from "react";
import { apiGet } from "@/lib/api";

// What GET /auth/me returns
export type CurrentUser = {
    id: string;
    name: string;
    email: string;
    company: { code: string; name: string } | null;
    role: { name: string; scope: "all" | "assigned" | "own"; permissions: string[] } | null;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | undefined> => {
    return apiGet<CurrentUser>("/auth/me");
});

// true if the user's role has this permission ("*" = everything)
export function userCan(user: CurrentUser | undefined, permission: string): boolean {
    const permissions = user?.role?.permissions ?? [];
    return permissions.includes("*") || permissions.includes(permission);
}
// Who an activation link belongs to (undefined = invalid or expired link)
export async function getActivation(token: string): Promise<{ name: string; email: string } | undefined> {
    return apiGet<{ name: string; email: string }>(`/auth/activate/${encodeURIComponent(token)}`);
}