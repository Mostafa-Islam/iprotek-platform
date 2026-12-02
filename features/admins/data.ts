/**
 * File: features/admins/data.ts
 * Purpose: Data access for admins (mock data now, NestJS API later).
 */
import { ADMINS } from "./mock";
import type { Admin } from "./types";

// All admins of the company
export async function getAdmins(): Promise<Admin[]> {
    return ADMINS;
}

// One admin by ID
export async function getAdminById(id: string): Promise<Admin | undefined> {
    return ADMINS.find((a) => a.id === id);
}

// How many admins use each role: { "ROLE-001": 3, "ROLE-004": 2, … } (for the roles list)
export async function getAdminCountByRole(): Promise<Record<string, number>> {
    return ADMINS.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.roleId]: (acc[a.roleId] ?? 0) + 1 }), {});
}