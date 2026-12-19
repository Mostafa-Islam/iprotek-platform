/**
 * File: features/privileges/reports/components/privilege-report.tsx
 * Purpose: The report pages of the Privileges module (Step 44, server component), drawn with the core report parts: card holders, offer
 *          redemptions per partner and month, class attendance.
 */
import { CircleAlert } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import type { ReportInfo } from "@/features/reports/catalog";
import ReportActions from "@/features/reports/components/report-actions";
import ReportFiltersBar from "@/features/reports/components/report-filters";
import ReportView from "@/features/reports/components/report-view";
import { apiQuery } from "@/lib/url-filters";
import { getPrivilegeReport, getPrivilegeReportOptions, type PrivilegeReportFilters } from "../../data";

const HINT: Record<string, string> = { "card-holders": "Cards made and ended in", "offer-redemptions": "Offers used in", "class-attendance": "Class dates in" };

export default async function PrivilegeReport({ info, filters, today }: { info: ReportInfo; filters: PrivilegeReportFilters; today: string }) {
    const [result, options, user] = await Promise.all([getPrivilegeReport(info.key, filters), getPrivilegeReportOptions(), getCurrentUser()]);
    const choices = (list: { id: string; name: string }[]) => list.map((x) => ({ value: x.id, label: x.name }));
    return (
        <>
            <PageHeader title={info.title} description={info.description} actions={<ReportActions exportHref={userCan(user, "reports.export") ? `/api/reports/${info.key}/export${apiQuery(filters)}` : undefined} />} />
            <ReportFiltersBar
                filters={filters}
                dateHint={HINT[info.key]}
                selects={[{ key: "buildingId", label: "Buildings", options: choices(options.buildings) }, ...(info.key === "offer-redemptions" ? [{ key: "partnerId", label: "Partners", options: choices(options.partners) }] : [])]}
                today={today}
            />
            {/* The API refused the filters */}
            {result ? <ReportView report={result} /> : <EmptyState icon={CircleAlert} title="These filters can't be used" description="Choose an end date on or after the start date, at most 5 years apart." />}
        </>
    );
}
