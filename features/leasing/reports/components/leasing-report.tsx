/**
 * File: features/leasing/reports/components/leasing-report.tsx
 * Purpose: The page body of the 3 Leasing reports (Step 38c, server component) — drawn with the CORE report parts
 *          (features/reports: filter bar, KPI tiles / bars / tables, Export + Print), like Facility Usage:
 *          - occupancy: today's picture (the dates are not used — the hint says so), filter building
 *          - lease-expiry: contracts ending in the period (default today → +90 days) + ended — not renewed; building, kind
 *          - pipeline: enquiries created in the period (default the last 90 days); building, source, officer
 *          Export Excel with reports.export (the API also needs leasing.export). The core page /reports/[report] maps the
 *          catalog keys to this component.
 */
import { CircleAlert } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import type { ReportInfo } from "@/features/reports/catalog";
import ReportActions from "@/features/reports/components/report-actions";
import ReportFiltersBar from "@/features/reports/components/report-filters";
import ReportView from "@/features/reports/components/report-view";
import type { ReportSelect } from "@/features/reports/types";
import { getLeasingReport, getLeasingReportOptions, leasingReportQuery, type LeasingReportFilters, type LeasingReportKey } from "../data";

// The date line of each report
const DATE_HINT: Record<LeasingReportKey, string> = {
    occupancy: "Shows today — the dates are not used",
    "lease-expiry": "Contracts ending between",
    pipeline: "Enquiries created between",
};

type LeasingReportProps = { info: ReportInfo; reportKey: LeasingReportKey; filters: LeasingReportFilters; today: string };

export default async function LeasingReport({ info, reportKey, filters, today }: LeasingReportProps) {
    const [result, options, user] = await Promise.all([getLeasingReport(reportKey, filters), getLeasingReportOptions(), getCurrentUser()]);
    const canExport = userCan(user, "reports.export") && userCan(user, "leasing.export");

    // The dropdowns of each report (data — the core filter bar draws them)
    const selects: ReportSelect[] = [{ key: "buildingId", label: "Buildings", options: options.buildings.map((b) => ({ value: b.id, label: `${b.code} · ${b.name}` })) }];
    if (reportKey === "lease-expiry") {
        selects.push({ key: "kind", label: "Kinds", options: [{ value: "TENANT_LEASE", label: "Tenant leases" }, { value: "MANAGEMENT", label: "Management agreements" }] });
    }
    if (reportKey === "pipeline") {
        selects.push({ key: "source", label: "Sources", options: options.sources });
        selects.push({ key: "officerId", label: "Officers", options: options.officers.map((o) => ({ value: o.id, label: o.name })) });
    }

    return (
        <>
            <PageHeader title={info.title} description={info.description} actions={<ReportActions exportHref={canExport ? `/api/reports/${info.key}/export?${leasingReportQuery(filters)}` : undefined} />} />

            <ReportFiltersBar filters={filters} dateHint={DATE_HINT[reportKey]} selects={selects} today={today} />

            {/* The API refused the filters (e.g. more than 366 days) */}
            {result ? (
                <ReportView report={result} />
            ) : (
                <EmptyState icon={CircleAlert} title="These filters can't be used" description="Choose an end date on or after the start date, at most 366 days apart." />
            )}
        </>
    );
}
