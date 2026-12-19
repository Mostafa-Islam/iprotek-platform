/**
 * File: app/(company)/reports/[report]/page.tsx
 * URL: /reports/<work-orders | technicians | ppm | assets | parts | work-requests | defects | facility-usage |
 *      occupancy | lease-expiry | pipeline | rent-collection | arrears-aging | cheque-register | deposits-held |
 *      owner-statement-summary | management-fee-income | commissions | ratings>
 *      (?from=&to=&buildingId=&categoryId=&status=&staffId=&period=; default = the last 30 days)
 * Purpose: One Maintenance report (module "maintenance", reports.view): filter bar, KPI tiles, CSS bars and tables —
 *          all numbers computed by the API inside the user's data scope. "Export Excel" (reports.export) and "Print".
 *          Unknown report → 404; without the module / permission the API's 403 shows the "No access" page.
 *          "facility-usage" (Facility Booking, Step 37) is drawn by its module's FacilityUsageReport (a core page may map
 *          catalog keys to a module's components, like the dashboard); occupancy / lease-expiry / pipeline (Leasing, Step 38)
 *          and the rent (Step 39) and owner billing reports (Step 40) by LeasingReport; "ratings" (core, Step 43) by RatingsReport; every other key is a Maintenance report.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { getReport, getReportFormOptions, reportQuery } from "@/features/maintenance/reports/data";
import FacilityUsageReport from "@/features/facilities/reports/components/facility-usage-report";
import LeasingReport from "@/features/leasing/reports/components/leasing-report";
import type { LeasingReportKey } from "@/features/leasing/reports/data";
import { REPORT_FILTERS, reportSelects } from "@/features/maintenance/reports/filters-config";
import type { ReportFilters, ReportKey } from "@/features/maintenance/reports/types";
import PrivilegeReport from "@/features/privileges/reports/components/privilege-report";
import RatingsReport from "@/features/ratings/components/ratings-report";
import { reportInfo } from "@/features/reports/catalog";
import ReportActions from "@/features/reports/components/report-actions";
import ReportFiltersBar from "@/features/reports/components/report-filters";
import ReportView from "@/features/reports/components/report-view";

// Page shell: params, searchParams and API calls are read inside <Suspense> (Cache Components)
export default function ReportPage({ params, searchParams }: PageProps<"/reports/[report]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading report…</p>}>
            <ReportContent params={params} searchParams={searchParams} />
        </Suspense>
    );
}

// "YYYY-MM-DD" of today in the company time zone, and n days before
const todayIn = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
function daysBefore(iso: string, n: number) {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
}

async function ReportContent({ params, searchParams }: { params: Promise<{ report: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { report } = await params;
    const info = reportInfo(report);
    if (!info) notFound();
    const key = report as ReportKey;

    // Filters from the URL (dates default to the last 30 days in the company time zone)
    const raw = await searchParams;
    const text = (k: string) => (typeof raw[k] === "string" && raw[k] ? (raw[k] as string) : undefined);
    const today = todayIn(await getTimeZone());

    // Facility Booking's report: the module's own page body (same core parts, its own filters)
    if (info.module === "facilities") {
        const usage = { from: text("from") ?? daysBefore(today, 29), to: text("to") ?? today, buildingId: text("buildingId"), facilityId: text("facilityId"), status: text("status") };
        return <FacilityUsageReport info={info} filters={usage} today={today} />;
    }

    // Ratings (core, Step 43): whatever residents rated
    if (report === "ratings") {
        const ratings = { from: text("from") ?? daysBefore(today, 29), to: text("to") ?? today, buildingId: text("buildingId"), source: text("source"), staffId: text("staffId"), vendorId: text("vendorId") };
        return <RatingsReport info={info} filters={ratings} today={today} />;
    }

    // Privileges & Classes (Step 44): the module's own page body
    if (info.module === "privileges") {
        const privileges = { from: text("from") ?? daysBefore(today, 29), to: text("to") ?? today, buildingId: text("buildingId"), partnerId: text("partnerId") };
        return <PrivilegeReport info={info} filters={privileges} today={today} />;
    }

    // Leasing's reports: its own page body. Expiry looks ahead (today → +90 days), the pipeline back (last 90 days)
    if (info.module === "leasing") {
        const ahead = report === "lease-expiry";
        const leasing = {
            from: text("from") ?? (ahead ? today : daysBefore(today, 89)),
            to: text("to") ?? (ahead ? daysBefore(today, -90) : today),
            buildingId: text("buildingId"),
            kind: text("kind"),
            source: text("source"),
            officerId: text("officerId"),
            status: text("status"),
        };
        return <LeasingReport info={info} reportKey={report as LeasingReportKey} filters={leasing} today={today} />;
    }

    const filters: ReportFilters = {
        from: text("from") ?? daysBefore(today, 29),
        to: text("to") ?? today,
        buildingId: text("buildingId"),
        categoryId: text("categoryId"),
        status: text("status"),
        staffId: text("staffId"),
        vendorId: text("vendorId"),
        period: text("period") === "week" ? "week" : key === "ppm" ? "month" : undefined,
    };

    const [result, options, user] = await Promise.all([getReport(key, filters), getReportFormOptions(), getCurrentUser()]);

    return (
        <>
            <PageHeader
                title={info.title}
                description={info.description}
                actions={<ReportActions exportHref={userCan(user, "reports.export") ? `/api/reports/${key}/export?${reportQuery(filters)}` : undefined} />}
            />

            <ReportFiltersBar filters={filters} dateHint={REPORT_FILTERS[key].dateHint} selects={reportSelects(key, options)} period={REPORT_FILTERS[key].period} today={today} />

            {/* The API refused the filters (e.g. more than 366 days) */}
            {result ? (
                <ReportView report={result} />
            ) : (
                <EmptyState icon={CircleAlert} title="These filters can't be used" description="Choose an end date on or after the start date, at most 366 days apart." />
            )}
        </>
    );
}
