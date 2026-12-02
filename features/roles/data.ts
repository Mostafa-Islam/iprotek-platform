/**
 * File: features/roles/data.ts
 * Purpose: Data access for roles. Pages call these functions only
 * (mock data now, NestJS API later).
 */
import { ALL_PERMISSIONS } from "@/config/modules";
import { ROLES } from "./mock";
import type { Role } from "./types";

// All roles of the company
export async function getRoles(): Promise<Role[]> {
    return ROLES;
}

// One role by ID
export async function getRoleById(id: string): Promise<Role | undefined> {
    return ROLES.find((r) => r.id === id);
}

// Role names as dropdown options (for forms and filters)
export async function getRoleOptions(): Promise<{ label: string; value: string }[]> {
    return ROLES.filter((r) => r.enabled).map((r) => ({ label: r.name, value: r.id }));
}

// "*" → every permission string; otherwise the role's own list
export function expandPermissions(role: Pick<Role, "permissions">): string[] {
    return role.permissions.includes("*") ? ALL_PERMISSIONS : role.permissions;
}