/**
 * File: features/admins/data.ts
 * Purpose: Data access for admins — reads from the NestJS API
 *          and turns API rows into the Admin type the UI uses.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { IdType } from "@/config/qatar";
import type { Admin, AdminStatus } from "./types";

// What GET /admins returns for one admin
type ApiAdmin = {
    id: string;
    name: string;
    email: string;
    jobTitle: string | null;
    phone: string | null;
    idType: string | null;
    idNumber: string | null;
    roleId: string | null;
    tags: string[];
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    updatedAt: string;
    lastLoginAt: string | null;
    buildings: { id: string }[];
    staff: { employeeId: string } | null; // login of a staff member
    resident: { unit: { number: string } } | null; // login of a resident
};

// API row → front-end Admin
function toAdmin(a: ApiAdmin): Admin {
    return {
        id: a.id,
        name: a.name,
        email: a.email,
        jobTitle: a.jobTitle ?? "",
        phone: a.phone ?? "",
        idType: (a.idType as IdType | null) ?? undefined,
        idNumber: a.idNumber ?? undefined,
        roleId: a.roleId ?? "",
        buildingIds: a.buildings.map((b) => b.id),
        tags: a.tags,
        status: a.status.toLowerCase() as AdminStatus,
        statusDate: a.updatedAt,
        lastLogin: a.lastLoginAt ?? undefined,
        staffEmployeeId: a.staff?.employeeId,
        residentUnit: a.resident?.unit.number,
    };
}

// All admins of the company
export async function getAdmins(): Promise<Admin[]> {
    const rows = (await apiGet<ApiAdmin[]>("/admins")) ?? [];
    return rows.map(toAdmin);
}