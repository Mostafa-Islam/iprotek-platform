/**
 * File: app/(company)/parts/page.tsx
 * URL: /parts  (?stock=LOW,OUT from the dashboard — filtered by the API's stock status, unknown values ignored)
 * Purpose: Spare Parts (Maintenance module) — header with "Stores" (→ Settings → Stores), "Import" and "Add Part"
 *          (spare-parts.create), 4 stat cards (Total parts, Low stock, Out of stock, Stock value) and the
 *          parts table with filters (category, store, stock level, search). Parts belong to the whole company
 *          (no data scope).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { pickList } from "@/lib/url-filters";

// Labels of the ?stock= filter
const STOCK_LABEL = { IN_STOCK: "In stock", LOW: "Low stock", OUT: "Out of stock" } as const;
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
import { hasModule } from "@/lib/permissions";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function PartsPage({ searchParams }: PageProps<"/parts">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading spare parts…</p>}>
            <PartsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PartsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Dashboard link: stock states the API filters (stockStatus)
    const stock = pickList((await searchParams).stock, z.enum(["IN_STOCK", "LOW", "OUT"]));
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={Package} title="Module not enabled" description="Spare parts come with the Asset & Maintenance module." />;
    }
    const can = { create: userCan(user, "spare-parts.create"), edit: userCan(user, "spare-parts.edit"), delete: userCan(user, "spare-parts.delete") };
    const [{ stats, parts }, options] = await Promise.all([getParts({ stock }), getPartFormOptions()]);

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

            <UrlFilterNote labels={stock ? [stock.map((s) => STOCK_LABEL[s]).join(", ")] : []} clearHref="/parts" />
            <PartsTable data={parts} options={options} can={can} />
        </>
    );
}
