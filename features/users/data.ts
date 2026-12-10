/**
 * File: features/users/data.ts
 * Purpose: Data access for users (residents) from the NestJS API,
 *          with the adapter API row → front-end Resident.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { IdType } from "@/config/qatar";
import { toPortalStatus } from "@/features/auth/portal";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { Resident, ResidentStatus, ResidentType } from "./types";

// GET /residents → one row
type ApiResident = {
    id: string;
    name: string;
    type: ResidentType;
    email: string | null;
    phone: string;
    idType: string | null;
    idNumber: string | null;
    unitId: string;
    unitNumber: string;
    levelId: string;
    levelName: string;
    buildingId: string;
    buildingName: string;
    appMember: boolean;
    tags: string[];
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    updatedAt: string;
    moveInDate: string | null; // "2026-03-01T00:00:00.000Z"
    leaseStart: string | null;
    leaseEnd: string | null;
    portalStatus: "ACTIVE" | "INACTIVE" | "PENDING" | null; // portal login
};

// "2026-03-01T00:00:00.000Z" → "2026-03-01"; null → undefined
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : undefined);

// API row → front-end Resident
function toResident(r: ApiResident): Resident {
    return {
        id: r.id,
        name: r.name,
        type: r.type,
        email: r.email ?? undefined,
        phone: r.phone,
        idType: (r.idType as IdType | null) ?? undefined,
        idNumber: r.idNumber ?? undefined,
        unitId: r.unitId,
        unitNumber: r.unitNumber,
        levelId: r.levelId,
        levelName: r.levelName,
        buildingId: r.buildingId,
        buildingName: r.buildingName,
        appMember: r.appMember,
        tags: r.tags,
        status: r.status.toLowerCase() as ResidentStatus,
        statusDate: r.updatedAt,
        moveInDate: day(r.moveInDate),
        leaseStart: day(r.leaseStart),
        leaseEnd: day(r.leaseEnd),
        portal: toPortalStatus(r.portalStatus),
    };
}

// Residents of the company, optionally of one building or one unit (unit detail page)
// status (API value): the dashboard's "active residents" link (filtered by the API)
export async function getResidents(filter: { buildingId?: string; unitId?: string; status?: "ACTIVE" | "INACTIVE" | "PENDING" } = {}): Promise<Resident[]> {
    const query = apiQuery(filter);

    const rows = (await apiGet<ApiResident[]>(`/residents${query}`)) ?? [];
    return rows.map(toResident);
}
