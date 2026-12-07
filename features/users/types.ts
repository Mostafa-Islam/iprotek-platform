/**
 * File: features/users/types.ts
 * Purpose: Types for users = residents / occupants linked to units
 * (same 4 types as TimeTec: Unit Owner, Unit Member, Master Tenant, Tenant Member).
 * Type values are the same as the API (ResidentType enum), so no mapping is needed.
 */
import type { IdType } from "@/config/qatar";
import type { PortalStatus } from "@/features/auth/portal";

export const RESIDENT_TYPES = ["owner", "member", "master_tenant", "tenant_member"] as const;
export type ResidentType = (typeof RESIDENT_TYPES)[number];

// Display labels + short explanation (used in lists and in the "Choose user type" step)
export const RESIDENT_TYPE_INFO: Record<ResidentType, { label: string; description: string }> = {
    owner: { label: "Unit Owner", description: "Property owner and primary account holder" },
    member: { label: "Unit Member", description: "Family member or authorized occupant" },
    master_tenant: { label: "Master Tenant", description: "Primary tenant and lease holder" },
    tenant_member: { label: "Tenant Member", description: "Sub-tenant or authorized tenant occupant" },
};

// Only tenants have lease dates
export const TENANT_TYPES: readonly ResidentType[] = ["master_tenant", "tenant_member"];

// pending = invited to the app, not activated yet; inactive = moved out
export type ResidentStatus = "active" | "inactive" | "pending";

export type Resident = {
    id: string;
    name: string;
    type: ResidentType;
    email?: string;
    phone: string;          // e.g. "+974 55123456"
    idType?: IdType;
    idNumber?: string;
    unitId: string;
    unitNumber: string;     // e.g. "U-0301"
    levelId: string;
    levelName: string;
    buildingId: string;
    buildingName: string;
    appMember: boolean;     // has the mobile app account (TimeTec "Members" / "Non-members" tabs)
    tags: string[];
    status: ResidentStatus;
    statusDate: string;     // last change (ISO date)
    moveInDate?: string;    // "YYYY-MM-DD"
    leaseStart?: string;    // tenants only
    leaseEnd?: string;
    portal?: PortalStatus;  // portal login (Requester role) status; undefined = none
};
