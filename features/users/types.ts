/**
 * File: features/users/types.ts
 * Purpose: Types for users = residents / occupants linked to units
 * (same 4 types as TimeTec: Unit Owner, Unit Member, Master Tenant, Tenant Member).
 * Type values are the same as the API (ResidentType enum), so no mapping is needed.
 * Step 34: resident documents (QID, passport, lease…) — kinds, limits, expiry states (computed by the API), stays.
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
    moveOutDate?: string;   // moved out (inactive): the day they left — the last stay (unit history, Step 31)
    leaseStart?: string;    // tenants only
    leaseEnd?: string;
    portal?: PortalStatus;  // portal login (Requester role) status; undefined = none
    documents?: DocumentSummary | null; // null = no resident-documents.view (the API leaves the counts out)
};

// ---------- Stays (move-in → move-out, Step 31) ----------

export type ResidentStay = {
    id: string;
    movedInOn: string;          // "YYYY-MM-DD"
    movedOutOn: string | null;  // null = still living there
    unitId: string;
    unitNumber: string;
    buildingName: string;
};

// The resident detail page: the list row + every stay (newest first)
export type ResidentDetail = Resident & { stays: ResidentStay[] };

// ---------- Documents (Step 34) — same values as the API's ResidentDocumentKind ----------

export const DOCUMENT_KINDS = ["QID", "PASSPORT", "LEASE_CONTRACT", "OWNERSHIP_DEED", "TENANCY_REGISTRATION", "OTHER"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
    QID: "QID",
    PASSPORT: "Passport",
    LEASE_CONTRACT: "Lease contract",
    OWNERSHIP_DEED: "Ownership deed",
    TENANCY_REGISTRATION: "Tenancy registration",
    OTHER: "Other document",
};

// Kinds that expire (the API's EXPIRY_KINDS — the rule itself lives only in the API, document-rules.ts)
export const EXPIRY_KINDS: readonly DocumentKind[] = ["QID", "PASSPORT", "LEASE_CONTRACT"];

// Same limits as the API (resident-document.schema.ts) — the browser check is a convenience only
export const MAX_RESIDENT_DOCUMENTS = 30;
export const MAX_RESIDENT_DOCUMENT_MB = 10;

export type ExpiryState = "none" | "expired" | "soon" | "ok";

// GET /residents/:id/documents → one row (state / alert / superseded from the API)
export type ResidentDocument = {
    id: string;
    kind: DocumentKind;
    title: string | null;
    fileName: string;
    mimeType: string;
    size: number;
    issueDate: string | null;   // "YYYY-MM-DD"
    expiryDate: string | null;
    expiryDays: number | null;  // negative = expired
    expiryState: ExpiryState;
    alert: "soon" | "expired" | null; // counts for the resident (newest of its kind, current resident)
    superseded: boolean;        // a newer document of the same kind counts instead
    stayId: string | null;
    stay: { movedInOn: string | null; movedOutOn: string | null; unitNumber: string } | null;
    uploadedByName: string;
    createdAt: string;
};

// Per resident on the list: how many documents, how many alerts
export type DocumentSummary = { total: number; expiring: number; expired: number };
