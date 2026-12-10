/**
 * File: app/(company)/ppm/page.tsx
 * URL: /ppm  (?due=week from the dashboard = plans due within 7 days, filtered by the API)
 * Purpose: Preventive Maintenance (Maintenance module) — header with "Add PPM Plan" (and the testing-only
 *          "Run scheduler" when the API has PPM_ALLOW_ASOF=true), 4 stat cards (Active, Paused, Due this week,
 *          Overdue) and the plan table with filters. The API returns only the plans inside the user's
 *          data scope (technician = plans naming them).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { pickOne } from "@/lib/url-filters";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddPpmButton from "@/features/maintenance/ppm/components/add-ppm-button";
import PpmStats from "@/features/maintenance/ppm/components/ppm-stats";
import PpmTable from "@/features/maintenance/ppm/components/ppm-table";
import RunSchedulerButton from "@/features/maintenance/ppm/components/run-scheduler-button";
import { getPpmFormOptions, getPpmPlans } from "@/features/maintenance/ppm/data";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function PpmPage({ searchParams }: PageProps<"/ppm">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading PPM plans…</p>}>
            <PpmContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PpmContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Dashboard link: plans due within 7 days (the plans' own dueThisWeek, API)
    const due = pickOne((await searchParams).due, z.literal("week"));
    const user = await getCurrentUser();
    const can = { create: userCan(user, "ppm.create"), edit: userCan(user, "ppm.edit"), delete: userCan(user, "ppm.delete") };

    // Form lists only when the user can add or edit
    const [{ today, allowAsOf, plans }, options] = await Promise.all([getPpmPlans({ due }), can.create || can.edit ? getPpmFormOptions() : undefined]);

    return (
        <>
            <PageHeader
                title="Preventive Maintenance"
                description={user?.role?.scope === "own" ? "PPM plans you are assigned to" : "Recurring maintenance plans that create work orders on schedule"}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {allowAsOf && can.edit && <RunSchedulerButton today={today} />}
                        {can.create && options && <AddPpmButton options={options} today={today} />}
                    </div>
                }
            />

            <UrlFilterNote labels={due ? ["Due in the next 7 days"] : []} clearHref="/ppm" />

            <PpmStats data={plans} />

            <PpmTable data={plans} today={today} can={can} options={options} />
        </>
    );
}
