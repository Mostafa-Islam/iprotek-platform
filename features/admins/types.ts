/**
 * File: features/admins/types.ts
 * Purpose: Types for admins (company staff who log in to the portal).
 */

import type { IdType } from "@/config/qatar"; // shared with residents

// pending = invited, has not activated the account yet
export type AdminStatus = "active" | "inactive" | "pending";

export type Admin = {
    id: string;             // e.g. "ADM-001"
    name: string;
    jobTitle: string;
    idType?: IdType;
    idNumber?: string;
    email: string;
    phone: string;          // e.g. "+974 5512 3456"
    roleId: string;         // one unified role
    buildingIds: string[];  // location access (used when the role scope is "assigned")
    tags: string[];
    status: AdminStatus;
    statusDate: string;     // when the status last changed (ISO date)
    lastLogin?: string;     // ISO date-time
    staffEmployeeId?: string; // set when this login belongs to a staff member (portal access) → "Staff" badge
    residentUnit?: string;    // set when this login belongs to a resident → "Resident" badge
};