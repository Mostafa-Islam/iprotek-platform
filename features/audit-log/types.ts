/**
 * File: features/audit-log/types.ts
 * Purpose: Types of the audit log (core) used by the UI. Same values as the API (enums AuditActorType, AuditAction).
 *          Client-safe: no server imports.
 */

// Who made the change (SUPPORT = iProtek staff inside the company, SYSTEM = automation)
export type AuditActorType = "ADMIN" | "STAFF" | "RESIDENT" | "PLATFORM" | "SUPPORT" | "SYSTEM";

// What kind of change
export type AuditAction =
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "STATUS_CHANGE"
    | "ASSIGN"
    | "CONVERT"
    | "REJECT"
    | "STOCK_MOVEMENT"
    | "IMPORT"
    | "EXPORT"
    | "LOGIN"
    | "PORTAL_ACCESS"
    | "SUPPORT_VISIT"
    | "DOWNLOAD"; // a resident document was opened / downloaded (Step 34) — the only logged read

// One changed field: before → after ("changed" = too big to keep, only the name)
export type AuditChange = { from: unknown; to: unknown } | "changed";

// One audit row
export type AuditRow = {
    id: string;
    createdAt: string;
    actorType: AuditActorType;
    actorId: string | null;
    actorName: string;
    action: AuditAction;
    entityType: string; // "work-order", "asset", "staff"… (labels.ts)
    entityId: string | null;
    entityCode: string | null;
    summary: string;
    changes: Record<string, AuditChange> | null;
    ip: string | null;
    supportSession: { id: string; mode: "READ_ONLY" | "FULL"; reason: string | null; startedAt: string } | null;
};

// GET /audit-logs → one page
export type AuditPage = { rows: AuditRow[]; total: number; page: number; pageSize: number };

// Filters (URL search params of /audit-log; dates YYYY-MM-DD in the company time zone)
export type AuditFilters = {
    from?: string;
    to?: string;
    actorType?: string;
    actorId?: string;
    entityType?: string;
    action?: string;
    q?: string;
    page?: string;
};

// Lists for the filter bar
export type AuditFilterOptions = {
    actors: { id: string; name: string; type: AuditActorType }[];
    entityTypes: string[];
};
