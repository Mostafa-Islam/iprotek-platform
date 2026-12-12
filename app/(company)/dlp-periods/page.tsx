/**
 * File: app/(company)/dlp-periods/page.tsx
 * URL: /dlp-periods  (?alert=ending|ended — dashboard links, filtered by the API)
 * Purpose: DLP Periods (Step 36, Maintenance module) — each building's Defect Liability Period after handover: the responsible
 *          contractor, handover → end date, state (ending ≤ 60 days, ended but not closed), open defects. Stat cards, filters,
 *          "Add DLP Period" (dlp-periods.create) and ⋯ Edit / Defects / Close / Activate / Delete.
 */
import { Suspense } from "react";
import { z } from "zod";
import { AlarmClock, Bug, ShieldAlert, ShieldCheck } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddDlpPeriodButton from "@/features/maintenance/dlp-periods/components/add-dlp-period-button";
import DlpPeriodsTable from "@/features/maintenance/dlp-periods/components/dlp-periods-table";
import { getDlpPeriodFormOptions, getDlpPeriods } from "@/features/maintenance/dlp-periods/data";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function DlpPeriodsPage({ searchParams }: PageProps<"/dlp-periods">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading DLP periods…</p>}>
            <DlpPeriodsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function DlpPeriodsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={ShieldCheck} title="Module not enabled" description="DLP periods come with the Asset & Maintenance module." />;
    }
    const alert = pickOne((await searchParams).alert, z.enum(["ending", "ended"]));
    const can = { create: userCan(user, "dlp-periods.create"), edit: userCan(user, "dlp-periods.edit"), delete: userCan(user, "dlp-periods.delete") };
    // The form lists load only for users who may add or edit
    const [periods, options] = await Promise.all([getDlpPeriods({ alert }), can.create || can.edit ? getDlpPeriodFormOptions() : undefined]);

    const count = (test: (p: (typeof periods)[number]) => boolean) => periods.filter(test).length;
    const ending = count((p) => p.dlpAlert === "ending");
    const ended = count((p) => p.dlpAlert === "ended");

    return (
        <>
            <PageHeader
                title="DLP Periods"
                description="Defect Liability Periods after handover — which contractor fixes defects in which building, and until when"
                actions={can.create && options && <AddDlpPeriodButton options={options} />}
            />

            <UrlFilterNote labels={alert ? [alert === "ending" ? "Ending in 60 days or less" : "Ended but not closed"] : []} clearHref="/dlp-periods" />

            {/* ---------- Stat cards (meaning colours; a good zero is calm) ---------- */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={ShieldCheck} label="Active periods" value={count((p) => p.status === "ACTIVE" && p.dlpState !== "ended")} caption="Contractor liable now" tone="success" />
                <StatCard icon={AlarmClock} label="Ending soon" value={ending} caption={ending ? "60 days or less — plan the final inspection" : "None in the next 60 days"} tone={ending ? "warning" : "primary"} />
                <StatCard icon={ShieldAlert} label="Ended, not closed" value={ended} caption={ended ? "Close them once their defects are done" : "All closed"} tone={ended ? "danger" : "success"} />
                <StatCard icon={Bug} label="Open defects" value={periods.reduce((sum, p) => sum + p.openDefects, 0)} caption="Under these periods" tone="indigo" />
            </div>

            <DlpPeriodsTable data={periods} options={options} can={can} showDefects={userCan(user, "defects.view")} />
        </>
    );
}
