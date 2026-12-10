/**
 * File: features/staff/data.ts
 * Purpose: Data access for staff from the NestJS API, with the adapter API row → front-end Staff.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { IdType } from "@/config/qatar";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import { toPortalStatus } from "@/features/auth/portal";
import type { Staff, StaffSkill, StaffStatus } from "./types";

// GET /staff → one row
type ApiStaff = {
    id: string;
    employeeId: string;
    name: string;
    jobTitle: string;
    department: string;
    phone: string;
    email: string | null;
    idType: string | null;
    idNumber: string | null;
    skills: string[];
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    userId: string | null;
    user: { status: "ACTIVE" | "INACTIVE" | "PENDING" } | null; // portal login
    updatedAt: string;
    buildings: { id: string; code: string; name: string }[];
};

// API row → front-end Staff
function toStaff(s: ApiStaff): Staff {
    return {
        id: s.id,
        employeeId: s.employeeId,
        name: s.name,
        jobTitle: s.jobTitle,
        department: s.department,
        phone: s.phone,
        email: s.email ?? undefined,
        idType: (s.idType as IdType | null) ?? undefined,
        idNumber: s.idNumber ?? undefined,
        skills: s.skills as StaffSkill[],
        buildings: s.buildings,
        status: s.status === "ACTIVE" ? "active" : ("inactive" as StaffStatus),
        statusDate: s.updatedAt,
        portal: toPortalStatus(s.user?.status),
    };
}

// All staff of the company (the page filters in the browser)
// status: the dashboard's "active staff" link (filtered by the API)
export async function getStaff(filter: { status?: "ACTIVE" | "INACTIVE" } = {}): Promise<Staff[]> {
    const rows = (await apiGet<ApiStaff[]>(`/staff${apiQuery(filter)}`)) ?? [];
    return rows.map(toStaff);
}
