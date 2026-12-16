/**
 * File: app/(company)/settings/email-log/page.tsx
 * URL: /settings/email-log  (?from=&to=&type=&status=&q=&page=)
 * Purpose: Email log (core, Step 41): every email the platform sent for this company, its status, and "Send again"
 *          (email-log.edit). Needs email-log.view (the API answers 403 → "No access" page); the data scope applies.
 */
import { Suspense } from "react";
import ServerPagination from "@/components/ui/data-table/server-pagination";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import EmailFiltersBar from "@/features/email-log/components/email-filters";
import EmailLogTable from "@/features/email-log/components/email-log-table";
import { getEmails } from "@/features/email-log/data";
import type { EmailFilters } from "@/features/email-log/types";

// Filter keys read from the URL (anything else is ignored)
const FILTER_KEYS = ["from", "to", "type", "status", "q", "page"] as const;

export default function EmailLogPage({ searchParams }: PageProps<"/settings/email-log">) {
    return (
        <>
            <PageHeader title="Email Log" description="Emails sent to owners and tenants — a new one is sent within a minute" />
            <Suspense fallback={<p className="text-ink-3">Loading emails…</p>}>
                <EmailLogContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function EmailLogContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const raw = await searchParams;
    const filters: EmailFilters = {};
    for (const key of FILTER_KEYS) {
        const value = raw[key];
        if (typeof value === "string" && value) filters[key] = value;
    }
    const [page, user] = await Promise.all([getEmails(filters), getCurrentUser()]);
    // Page links keep the filters
    const params = Object.fromEntries(Object.entries(filters).filter(([key]) => key !== "page")) as Record<string, string>;

    return (
        <>
            <EmailFiltersBar filters={filters} />
            <EmailLogTable data={page.rows} canResend={userCan(user, "email-log.edit")} />
            <div className="mt-3 overflow-hidden rounded-card border border-border bg-surface shadow-card">
                <ServerPagination path="/settings/email-log" params={params} page={page.page} pageSize={page.pageSize} total={page.total} />
            </div>
        </>
    );
}
