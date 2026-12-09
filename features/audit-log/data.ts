/**
 * File: features/audit-log/data.ts
 * Purpose: Reads the audit log (core) from the API: one filtered page, the filter lists, and the history of one
 *          record (History tab on asset / work-order pages). The API keeps every company to its own rows.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { AuditFilterOptions, AuditFilters, AuditPage, AuditRow } from "./types";

// Page size of the audit log list
export const AUDIT_PAGE_SIZE = 25;

// Filters → query string (empty values left out); shared with the export link
export function auditQuery(filters: AuditFilters, extra: Record<string, string> = {}): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, ...extra })) if (value) params.set(key, value);
    return params.toString();
}

// One page of the log (newest first). A bad filter (e.g. end before start) → empty page instead of an error page.
export async function getAuditLogs(filters: AuditFilters): Promise<AuditPage> {
    const page = await apiGet<AuditPage>(`/audit-logs?${auditQuery(filters, { pageSize: String(AUDIT_PAGE_SIZE) })}`);
    return page ?? { rows: [], total: 0, page: 1, pageSize: AUDIT_PAGE_SIZE };
}

// People and record types found in the log (filter dropdowns)
export async function getAuditFilterOptions(): Promise<AuditFilterOptions> {
    return (await apiGet<AuditFilterOptions>("/audit-logs/filters")) ?? { actors: [], entityTypes: [] };
}

// History of one record, newest first (e.g. getEntityHistory("asset", id))
export async function getEntityHistory(entityType: string, entityId: string): Promise<AuditRow[]> {
    return (await apiGet<AuditRow[]>(`/audit-logs/entity/${encodeURIComponent(entityType)}/${entityId}`)) ?? [];
}
