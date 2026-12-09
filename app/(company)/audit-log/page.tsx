/**
 * File: app/(company)/audit-log/page.tsx
 * URL: /audit-log  (?from=&to=&actorId=&actorType=&entityType=&action=&q=&page=)
 * Purpose: Audit Log (core) — who changed what and when in this company: filter bar, one server page of rows
 *          (25, newest first), a details drawer with before → after, and "Export Excel" (audit-log.export; the export
 *          itself is logged). Changes made by iProtek staff during a support visit show "iProtek Support".
 *          Needs audit-log.view (the API answers 403 → "No access" page).
 */
import { Suspense } from "react";
import { FileSpreadsheet } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import ServerPagination from "@/components/ui/data-table/server-pagination";
import AuditFiltersBar from "@/features/audit-log/components/audit-filters";
import AuditLogTable from "@/features/audit-log/components/audit-log-table";
import { auditQuery, getAuditFilterOptions, getAuditLogs } from "@/features/audit-log/data";
import type { AuditFilters } from "@/features/audit-log/types";
import { getCurrentUser, userCan } from "@/features/auth/data";

// Filter keys read from the URL (anything else is ignored)
const FILTER_KEYS = ["from", "to", "actorType", "actorId", "entityType", "action", "q", "page"] as const;

// Page shell: searchParams and API calls are read inside <Suspense> (Cache Components)
export default function AuditLogPage({ searchParams }: PageProps<"/audit-log">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading audit log…</p>}>
            <AuditLogContent searchParams={searchParams} />
        </Suspense>
    );
}

// Filters from the URL → one page of rows + the filter lists
async function AuditLogContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const raw = await searchParams;
    const filters: AuditFilters = {};
    for (const key of FILTER_KEYS) {
        const value = raw[key];
        if (typeof value === "string" && value) filters[key] = value;
    }

    const [page, options, user] = await Promise.all([getAuditLogs(filters), getAuditFilterOptions(), getCurrentUser()]);
    // Filters without the page number (export link, page links)
    const withoutPage: AuditFilters = { ...filters, page: undefined };
    const exportQuery = auditQuery(withoutPage);

    return (
        <>
            <PageHeader
                title="Audit Log"
                description="Who changed what, and when — every change in your company, including iProtek support visits"
                actions={
                    userCan(user, "audit-log.export") && (
                        // Same filters as the list (max 10,000 rows); a plain link: the route sends the file
                        <a
                            href={`/api/audit-logs/export${exportQuery ? `?${exportQuery}` : ""}`}
                            className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg"
                        >
                            <FileSpreadsheet className="size-4" />
                            Export Excel
                        </a>
                    )
                }
            />

            <AuditFiltersBar filters={filters} options={options} />

            {/* ---------- Rows (one server page) + page links ---------- */}
            <AuditLogTable data={page.rows} />
            <div className="mt-3 overflow-hidden rounded-card border border-border bg-surface shadow-card">
                <ServerPagination path="/audit-log" params={Object.fromEntries(Object.entries(withoutPage).filter(([, v]) => !!v)) as Record<string, string>} page={page.page} pageSize={page.pageSize} total={page.total} />
            </div>
        </>
    );
}
