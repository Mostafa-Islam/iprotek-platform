/**
 * File: features/users/types.ts
 * Purpose: Types for users = residents / occupants linked to units
 * (same 4 types as TimeTec: Unit Owner, Unit Member, Master Tenant, Tenant Member).
 */

export const RESIDENT_TYPES = ["owner", "member", "master-tenant", "tenant-member"] as const;
export type ResidentType = (typeof RESIDENT_TYPES)[number];

// Display labels + short explanation (used in lists and in the "Choose user type" step)
export const RESIDENT_TYPE_INFO: Record<ResidentType, { label: string; description: string }> = {
    owner: { label: "Unit Owner", description: "Property owner and primary account holder" },
    member: { label: "Unit Member", description: "Family member or authorized occupant" },
    "master-tenant": { label: "Master Tenant", description: "Primary tenant and lease holder" },
    "tenant-member": { label: "Tenant Member", description: "Sub-tenant or authorized tenant occupant" },
};

// pending = invited to the app, not activated yet
export type ResidentStatus = "active" | "inactive" | "pending";

export type Resident = {
    id: string;           // e.g. "USR-0001"
    name: string;
    type: ResidentType;
    email: string;
    phone: string;
    unitId: string;       // main unit, e.g. "PRL-0101"
    unitName: string;
    buildingId: string;
    buildingName: string;
    levelName: string;
    appMember: boolean;   // has the mobile app account (TimeTec "Members" / "Non-members" tabs)
    tags: string[];
    status: ResidentStatus;
    statusDate: string;   // ISO date
};