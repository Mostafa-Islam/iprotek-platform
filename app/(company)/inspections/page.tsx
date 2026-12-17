/**
 * File: app/(company)/inspections/page.tsx
 * URL: /inspections  (?status=OPEN|SIGNED|UNSIGNED|CANCELLED · ?kind=MOVE_IN|MOVE_OUT · ?unitId= — the dashboard and unit page link here)
 * Purpose: Move-in / move-out forms (Resident Services module, inspections.view, Step 43) inside the user's scope. A move of a unit owner
 *          or master tenant makes its form by itself; "New form" prepares one earlier (inspections.create).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { CheckCircle2, ClipboardCheck, LogIn, LogOut, UserX } from "lucide-react";
import { z } from "zod";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { NewInspectionButton } from "@/features/services/components/inspection-buttons";
import InspectionsTable from "@/features/services/components/inspections-table";
import { getInspections, getInspectionStays } from "@/features/services/data";
import { INSPECTION_STATUS_LABEL, KIND_LABEL } from "@/features/services/tones";
import { INSPECTION_KINDS, INSPECTION_STATUSES } from "@/features/services/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function InspectionsPage({ searchParams }: PageProps<"/inspections">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading forms…</p>}>
            <InspectionsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function InspectionsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
    if (!hasModule(user, "services")) return <EmptyState icon={ClipboardCheck} title="Module not enabled" description="Resident Services isn't part of your company's subscription." />;
    if (!userCan(user, "inspections.view")) forbidden();

    const status = pickOne(params.status, z.enum(INSPECTION_STATUSES));
    const kind = pickOne(params.kind, z.enum(INSPECTION_KINDS));
    const unitId = pickOne(params.unitId, z.uuid());
    const canCreate = userCan(user, "inspections.create");
    const [{ rows, counts, truncated }, stays] = await Promise.all([getInspections({ status, kind, unitId }), canCreate ? getInspectionStays() : []]);
    const labels = [...(kind ? [KIND_LABEL[kind]] : []), ...(status ? [INSPECTION_STATUS_LABEL[status]] : []), ...(unitId ? [rows[0]?.unitNumber ?? "One unit"] : [])];

    const cards = [
        { href: "/inspections?status=OPEN&kind=MOVE_IN", icon: LogIn, label: "Open move-in forms", value: counts.openMoveIn, tone: counts.openMoveIn ? ("warning" as const) : ("success" as const) },
        { href: "/inspections?status=OPEN&kind=MOVE_OUT", icon: LogOut, label: "Open move-out forms", value: counts.openMoveOut, tone: counts.openMoveOut ? ("danger" as const) : ("success" as const) },
        { href: "/inspections?status=SIGNED", icon: CheckCircle2, label: "Signed by both", value: counts.signed, tone: "success" as const },
        { href: "/inspections?status=UNSIGNED", icon: UserX, label: "Resident did not sign", value: counts.unsigned, tone: "indigo" as const },
    ];

    return (
        <>
            <PageHeader title="Move-in / Move-out" description="The condition of a unit when someone moves in or out, signed by both sides" actions={canCreate && <NewInspectionButton stays={stays} />} />
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((c) => (
                    <Link key={c.href} href={c.href}>
                        <StatCard icon={c.icon} label={c.label} value={c.value} tone={c.tone} />
                    </Link>
                ))}
            </div>
            <UrlFilterNote labels={labels} clearHref="/inspections" />
            {truncated && <p className="mb-3 text-small text-warning-ink">Showing the latest 500 forms — open one of the cards to narrow the list.</p>}
            <InspectionsTable data={rows} />
        </>
    );
}
