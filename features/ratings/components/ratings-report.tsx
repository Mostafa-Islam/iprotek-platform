/**
 * File: features/ratings/components/ratings-report.tsx
 * Purpose: The Ratings report page body (Step 43, server component), drawn with the core report parts: ratings given in the period, filters
 *          building / job type / technician / vendor (in the URL), Export Excel with reports.export. It shows whatever was rated.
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
import { getRatingReport, getRatingReportOptions, type RatingReportFilters } from "../data";
import { RATING_SOURCE_OPTIONS } from "../types";

export default async function RatingsReport({ info, filters, today }: { info: ReportInfo; filters: RatingReportFilters; today: string }) {
    const [result, options, user] = await Promise.all([getRatingReport(filters), getRatingReportOptions(), getCurrentUser()]);
    const choices = (list: { id: string; name: string }[]) => list.map((x) => ({ value: x.id, label: x.name }));

    return (
        <>
            <PageHeader title={info.title} description={info.description} actions={<ReportActions exportHref={userCan(user, "reports.export") ? `/api/reports/${info.key}/export${apiQuery(filters)}` : undefined} />} />
            <ReportFiltersBar
                filters={filters}
                dateHint="Ratings given in"
                selects={[
                    { key: "buildingId", label: "Buildings", options: choices(options.buildings) },
                    { key: "source", label: "Job types", options: RATING_SOURCE_OPTIONS },
                    { key: "staffId", label: "Technicians", options: choices(options.staff) },
                    { key: "vendorId", label: "Vendors", options: choices(options.vendors) },
                ]}
                today={today}
            />
            {/* The API refused the filters (e.g. more than 366 days) */}
            {result ? <ReportView report={result} /> : <EmptyState icon={CircleAlert} title="These filters can't be used" description="Choose an end date on or after the start date, at most 366 days apart." />}
        </>
    );
}
