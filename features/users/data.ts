/**
 * File: features/users/data.ts
 * Purpose: Data access for users (residents) from the NestJS API,
 *          with the adapter API row → front-end Resident.
 *          Step 34: one resident with their stays (detail page) and their documents (resident-documents.view).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { IdType } from "@/config/qatar";
import { toPortalStatus } from "@/features/auth/portal";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { DocumentSummary, Resident, ResidentDetail, ResidentDocument, ResidentStatus, ResidentStay, ResidentType } from "./types";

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
    moveOutDate: string | null; // "2026-09-30" — inactive residents only (their last stay)
    leaseStart: string | null;
    leaseEnd: string | null;
    portalStatus: "ACTIVE" | "INACTIVE" | "PENDING" | null; // portal login
    documents?: DocumentSummary | null; // null = no resident-documents.view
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
        moveOutDate: r.moveOutDate ?? undefined,
        leaseStart: day(r.leaseStart),
        leaseEnd: day(r.leaseEnd),
        portal: toPortalStatus(r.portalStatus),
        documents: r.documents ?? null,
    };
}

// Residents of the company, optionally of one building or one unit (unit detail page)
// status (API value): the dashboard's "active residents" link; documents: "Documents expiring" links (both filtered by the API)
export async function getResidents(
    filter: { buildingId?: string; unitId?: string; status?: "ACTIVE" | "INACTIVE" | "PENDING"; documents?: "expiring" | "expired" } = {},
): Promise<Resident[]> {
    const query = apiQuery(filter);

    const rows = (await apiGet<ApiResident[]>(`/residents${query}`)) ?? [];
    return rows.map(toResident);
}

// One resident + all their stays (detail page); undefined = not found / another company's
export async function getResident(id: string): Promise<ResidentDetail | undefined> {
    const row = await apiGet<ApiResident & { stays: ResidentStay[] }>(`/residents/${id}`);
    return row ? { ...toResident(row), stays: row.stays } : undefined;
}

// Documents of one resident (needs resident-documents.view — only called when the user has it)
export async function getResidentDocuments(id: string): Promise<ResidentDocument[]> {
    return (await apiGet<ResidentDocument[]>(`/residents/${id}/documents`)) ?? [];
}
