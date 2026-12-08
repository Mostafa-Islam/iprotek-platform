/**
 * File: app/(company)/parts/page.tsx
 * URL: /parts
 * Purpose: Spare Parts (Maintenance module) — header with "Stores" (→ Settings → Stores), "Import" and "Add Part"
 *          (spare-parts.create), 4 stat cards (Total parts, Low stock, Out of stock, Stock value) and the
 *          parts table with filters (category, store, stock level, search). Parts belong to the whole company
 *          (no data scope).
 */
import { Suspense } from "react";
import Link from "next/link";
import { Package, Warehouse } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddPartButton from "@/features/maintenance/parts/components/add-part-button";
import PartStats from "@/features/maintenance/parts/components/part-stats";
import PartsTable from "@/features/maintenance/parts/components/parts-table";
import { getPartFormOptions, getParts } from "@/features/maintenance/parts/data";
import { mockSession } from "@/lib/mock-session";
import { hasModule } from "@/lib/permissions";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function PartsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading spare parts…</p>}>
            <PartsContent />
        </Suspense>
    );
}

async function PartsContent() {
    if (!hasModule(mockSession, "maintenance")) {
        return <EmptyState icon={Package} title="Module not enabled" description="Spare parts come with the Asset & Maintenance module." />;
    }
    const user = await getCurrentUser();
    const can = { create: userCan(user, "spare-parts.create"), edit: userCan(user, "spare-parts.edit"), delete: userCan(user, "spare-parts.delete") };
    const [{ stats, parts }, options] = await Promise.all([getParts(), getPartFormOptions()]);

    return (
        <>
            <PageHeader
                title="Spare Parts"
                description="Parts and consumables, stock per store, receipts and issues to work orders"
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href="/settings/stores" className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                            <Warehouse className="size-4" />
                            Stores
                        </Link>
                        {can.create && <ImportLink entity="parts" />}
                        {can.create && <AddPartButton options={options} />}
                    </div>
                }
            />
            <PartStats stats={stats} />
            <PartsTable data={parts} options={options} can={can} />
        </>
    );
}
