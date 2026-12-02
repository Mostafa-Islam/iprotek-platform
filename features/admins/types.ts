/**
 * File: features/admins/types.ts
 * Purpose: Types for admins (company staff who log in to the portal).
 */

// Qatar ID types (TimeTec uses MYKAD etc. for Malaysia)
export const ID_TYPES = ["QID", "Passport", "Employee ID", "Work Permit", "Driving License", "Other"] as const;
export type IdType = (typeof ID_TYPES)[number];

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
};