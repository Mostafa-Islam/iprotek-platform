/**
 * File: features/facilities/reports/components/facility-usage-report.tsx
 * Purpose: The Facility Usage report page body (Step 37, server component) — drawn with the CORE report parts
 *          (features/reports: filter bar, KPI tiles / bars / tables, Export + Print), like the Maintenance reports:
 *          bookings STARTING in the period, filters building / facility / status (in the URL), Export Excel with
 *          reports.export (the API also needs facilities.export). The core page /reports/[report] maps the catalog key
 *          "facility-usage" to this component.
 */
import { CircleAlert } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import type { ReportInfo } from "@/features/reports/catalog";
import ReportActions from "@/features/reports/components/report-actions";
import ReportFiltersBar from "@/features/reports/components/report-filters";
import ReportView from "@/features/reports/components/report-view";
import { BOOKING_STATUS_OPTIONS } from "../../tones";
import { getUsageFormOptions, getUsageReport, usageQuery, type UsageFilters } from "../data";

type FacilityUsageReportProps = { info: ReportInfo; filters: UsageFilters; today: string };

export default async function FacilityUsageReport({ info, filters, today }: FacilityUsageReportProps) {
    const [result, options, user] = await Promise.all([getUsageReport(filters), getUsageFormOptions(), getCurrentUser()]);
    const canExport = userCan(user, "reports.export") && userCan(user, "facilities.export");

    // The facility list follows the chosen building
    const facilities = options.facilities.filter((f) => !filters.buildingId || f.buildingId === filters.buildingId);

    return (
        <>
            <PageHeader title={info.title} description={info.description} actions={<ReportActions exportHref={canExport ? `/api/reports/${info.key}/export?${usageQuery(filters)}` : undefined} />} />

            <ReportFiltersBar
                filters={filters}
                dateHint="Bookings starting in"
                selects={[
                    { key: "buildingId", label: "Buildings", options: options.buildings.map((b) => ({ value: b.id, label: `${b.code} · ${b.name}` })) },
                    { key: "facilityId", label: "Facilities", options: facilities.map((f) => ({ value: f.id, label: `${f.name} (${f.buildingName})` })) },
                    { key: "status", label: "Statuses", options: BOOKING_STATUS_OPTIONS },
                ]}
                today={today}
            />

            {/* The API refused the filters (e.g. more than 366 days) */}
            {result ? (
                <ReportView report={result} />
            ) : (
                <EmptyState icon={CircleAlert} title="These filters can't be used" description="Choose an end date on or after the start date, at most 366 days apart." />
            )}
        </>
    );
}
