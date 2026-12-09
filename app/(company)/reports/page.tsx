/**
 * File: app/(company)/reports/page.tsx
 * URL: /reports
 * Purpose: Reports landing page (core, reports.view): one card per report of the company's modules
 *          (features/reports/catalog.ts). Without a module that has reports → an empty state.
 */
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, FileBarChart } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { REPORTS } from "@/features/reports/catalog";
import { hasModule } from "@/lib/permissions";
import { forbidden } from "next/navigation";

export default function ReportsPage() {
    return (
        <>
            <PageHeader title="Reports" description="Figures for your company, computed from live data inside your data scope — export to Excel or print" />
            <Suspense fallback={<p className="text-ink-3">Loading reports…</p>}>
                <ReportCards />
            </Suspense>
        </>
    );
}

// Cards of the reports the company's modules include
async function ReportCards() {
    const user = await getCurrentUser();
    if (!userCan(user, "reports.view")) forbidden();
    const reports = REPORTS.filter((r) => hasModule(user, r.module));

    if (reports.length === 0) {
        return <EmptyState icon={FileBarChart} title="No reports yet" description="Reports come with modules such as Asset & Maintenance." />;
    }

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reports.map(({ key, title, description, icon: Icon }) => (
                <Link
                    key={key}
                    href={`/reports/${key}`}
                    className="group flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card transition-colors hover:border-primary-500"
                >
                    <span className="grid size-10 place-items-center rounded-control bg-primary-50 text-primary-600">
                        <Icon className="size-5" />
                    </span>
                    <div className="flex-1">
                        <h2 className="text-h3 font-semibold text-ink">{title}</h2>
                        <p className="mt-1 text-small text-ink-2">{description}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-small font-medium text-primary-600">
                        Open report <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                    </span>
                </Link>
            ))}
        </div>
    );
}
