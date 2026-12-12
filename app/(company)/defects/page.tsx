/**
 * File: app/(company)/defects/page.tsx
 * URL: /defects  (?status=A,B · ?overdue=1 · ?eligibility=eligible|not-eligible|pending · ?vendorId= · ?dlpPeriodId= · ?buildingId= ·
 *                 ?open=1 — dashboard / period links, filtered by the API, unknown values ignored · ?new=1 opens Report Defect)
 * Purpose: Defects (DLP) — Step 36, Maintenance module. Defects found after handover, checked against the contractor's Defect
 *          Liability Period: 4 stat cards, status chips, filters (building, contractor, eligibility, severity, overdue), search,
 *          and "Report Defect" (defects.create). Rows are limited to the user's scope by the API.
 */
import { Suspense } from "react";
import { z } from "zod";
import { Bug } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import AddDefectButton from "@/features/maintenance/defects/components/add-defect-button";
import DefectStats from "@/features/maintenance/defects/components/defect-stats";
import DefectsTable from "@/features/maintenance/defects/components/defects-table";
import { getDefectFormOptions, getDefects } from "@/features/maintenance/defects/data";
import { todayIn } from "@/features/maintenance/defects/status";
import { DEFECT_STATUS_LABEL, ELIGIBILITY_LABEL } from "@/features/maintenance/defects/tones";
import { DEFECT_STATUSES } from "@/features/maintenance/defects/types";
import { hasModule } from "@/lib/permissions";
import { pickFlag, pickList, pickOne } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function DefectsPage({ searchParams }: PageProps<"/defects">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading defects…</p>}>
            <DefectsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function DefectsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={Bug} title="Module not enabled" description="DLP defects come with the Asset & Maintenance module." />;
    }

    // Links (dashboard, period page): filters the API applies; bad values are ignored
    const params = await searchParams;
    const filter = {
        status: pickList(params.status, z.enum(DEFECT_STATUSES)),
        overdue: pickFlag(params.overdue),
        open: pickFlag(params.open),
        eligibility: pickOne(params.eligibility, z.enum(["eligible", "not-eligible", "pending"])),
        vendorId: pickOne(params.vendorId, z.uuid()),
        dlpPeriodId: pickOne(params.dlpPeriodId, z.uuid()),
        buildingId: pickOne(params.buildingId, z.uuid()),
    };
    const canCreate = userCan(user, "defects.create");
    const [defects, options, tz] = await Promise.all([getDefects(filter), canCreate ? getDefectFormOptions() : undefined, getTimeZone()]);

    // "Showing: …" note for the link filters
    const labels = [
        filter.status ? filter.status.map((s) => DEFECT_STATUS_LABEL[s]).join(", ") : "",
        filter.overdue ? "Overdue" : "",
        filter.open ? "Open" : "",
        filter.eligibility ? ELIGIBILITY_LABEL[filter.eligibility] : "",
        filter.vendorId ? (defects.find((d) => d.vendorId === filter.vendorId)?.vendorName ?? "One contractor") : "",
        filter.dlpPeriodId ? (defects.find((d) => d.dlpPeriod?.id === filter.dlpPeriodId)?.dlpPeriod?.code ?? "One DLP period") : "",
        filter.buildingId ? (defects.find((d) => d.buildingId === filter.buildingId)?.buildingName ?? "One building") : "",
    ].filter(Boolean);

    return (
        <>
            <PageHeader
                title="Defects (DLP)"
                description="Defects found after handover — checked against the contractor's Defect Liability Period, sent, inspected and verified"
                actions={options && <AddDefectButton options={options} today={todayIn(tz)} defaultOpen={pickFlag(params.new)} />}
            />

            <UrlFilterNote labels={labels} clearHref="/defects" />

            <DefectStats data={defects} />

            <DefectsTable data={defects} />
        </>
    );
}
