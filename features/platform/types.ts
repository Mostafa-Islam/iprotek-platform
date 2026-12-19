/**
 * File: features/platform/types.ts
 * Purpose: Types of the iProtek Super Admin portal (companies, subscriptions, support visits) — client-safe.
 *          Dates are ISO strings; module dates are plain "YYYY-MM-DD".
 */
import type { ModuleKey } from "@/config/modules";
import type { SupportMode } from "@/features/auth/types";

export type CompanyStatus = "ACTIVE" | "INACTIVE"; // INACTIVE = suspended

// One row of /platform/companies
export type CompanyRow = {
    id: string;
    code: string; // TNT-0001
    name: string;
    nameAr: string | null;
    status: CompanyStatus;
    createdAt: string;
    usersCount: number; // every login (admins + staff / resident portal logins)
    buildingsCount: number;
    modules: ModuleKey[]; // sellable modules active today
};

// A sellable module of one company (row or "not subscribed")
export type CompanyModuleInfo = {
    key: ModuleKey;
    label: string;
    built: boolean; // false = "Coming soon"
    enabled: boolean;
    startsAt: string | null; // "YYYY-MM-DD"
    expiresAt: string | null; // "YYYY-MM-DD", last day included
    notes: string | null;
    updatedAt: string | null;
    updatedByName: string | null;
    active: boolean; // on today (company time zone)
};

// An admin login of the company (not a staff / resident portal login)
export type CompanyAdmin = {
    id: string;
    name: string;
    email: string;
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    lastLoginAt: string | null;
    createdAt: string;
    roleName: string | null;
};

// Usage counters on the detail page
export type CompanyUsage = {
    buildings: number;
    units: number;
    residents: number;
    staff: number;
    users: number;
    assets: number;
    openWorkOrders: number;
    portalLogins: number; // staff / resident logins
};

// GET /platform/companies/:id
export type CompanyDetail = {
    id: string;
    code: string;
    name: string;
    nameAr: string | null;
    status: CompanyStatus;
    crNumber: string | null;
    contactName: string | null;
    contactEmail: string | null;
    phone: string | null;
    city: string | null;
    zone: string | null;
    street: string | null;
    buildingNo: string | null;
    suspendedAt: string | null;
    suspendedReason: string | null;
    createdAt: string;
    updatedAt: string;
    timeZone: string; // General settings
    modules: CompanyModuleInfo[];
    assistantKeyAllowed: boolean; // the AI assistant may use iProtek's own key (Step 44)
    usage: CompanyUsage;
    admins: CompanyAdmin[];
};

// GET /platform/overview
export type PlatformOverview = {
    companies: { total: number; active: number; suspended: number };
    modules: { key: ModuleKey; label: string; companies: number }[];
    activeUsers: number;
    recent: CompanyRow[];
};

// One support visit with its requests (GET /platform/companies/:id/support-log)
export type SupportVisit = {
    id: string;
    userName: string;
    mode: SupportMode;
    reason: string | null;
    startedAt: string;
    expiresAt: string;
    endedAt: string | null;
    actionCount: number;
    actions: { id: string; method: string; path: string; statusCode: number; at: string }[];
};

// What the platform user may do on a company page (from their platform role)
export type CompanyPermissions = { create: boolean; edit: boolean; suspend: boolean; modules: boolean; enter: boolean; testEmail: boolean; mode: SupportMode };
