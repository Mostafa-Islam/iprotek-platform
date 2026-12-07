/**
 * File: features/roles/data.ts
 * Purpose: Data access for roles — reads from the NestJS API.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { ALL_PERMISSIONS } from "@/config/modules";
import { apiGet } from "@/lib/api";
import type { Role } from "./types";

// What GET /roles returns: a Role + how many admins use it
export type RoleRow = Role & { adminCount: number };

// All roles of the company (with admin counts)
export async function getRoles(): Promise<RoleRow[]> {
    return (await apiGet<RoleRow[]>("/roles")) ?? [];
}

// Role names as dropdown options (for forms and filters)
export async function getRoleOptions(): Promise<{ label: string; value: string }[]> {
    const roles = await getRoles();
    return roles.filter((r) => r.enabled).map((r) => ({ label: r.name, value: r.id }));
}

// "*" → every permission string; otherwise the role's own list
export function expandPermissions(role: Pick<Role, "permissions">): string[] {
    return role.permissions.includes("*") ? ALL_PERMISSIONS : role.permissions;
}