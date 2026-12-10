/**
 * File: app/(company)/assets/page.tsx
 * URL: /assets  (?status=UNDER_MAINTENANCE · ?warranty=soon|expired from the dashboard — filtered by the API,
 *      warranty = the API's warrantyAlert; unknown values ignored)
 * Purpose: Asset Register (Maintenance module) — header with "Categories", "Import" (Excel wizard) + "Add Asset",
 *          4 stat cards, and the assets table (filters: building, category, status, criticality).
 *          "?new=1" (dashboard quick action) opens the Add form at once (only when the user may add).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { ASSET_STATUS_LABEL } from "@/features/maintenance/tones";
import { ASSET_STATUSES } from "@/features/maintenance/types";
import { pickFlag, pickOne } from "@/lib/url-filters";
import Link from "next/link";
import { Tags } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import AddAssetButton from "@/features/maintenance/components/add-asset-button";
import AssetStats from "@/features/maintenance/components/asset-stats";
import AssetsTable from "@/features/maintenance/components/assets-table";
import { categoriesFromAssets, getAssets, getCategories } from "@/features/maintenance/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function AssetsPage({ searchParams }: PageProps<"/assets">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading assets…</p>}>
            <AssetsContent searchParams={searchParams} />
        </Suspense>
    );
}

// Loads the assets (+ the form lists only for users who can add / edit), then renders the page
async function AssetsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    // Dashboard links: status / warranty alert filtered by the API
    const params = await searchParams;
    const status = pickOne(params.status, z.enum(ASSET_STATUSES));
    const warranty = pickOne(params.warranty, z.enum(["soon", "expired"]));
    const labels = [status && ASSET_STATUS_LABEL[status], warranty && (warranty === "soon" ? "Warranty expiring soon" : "Warranty expired")].filter((l): l is string => !!l);
    const canWrite = userCan(user, "assets.create") || userCan(user, "assets.edit");

    // Form lists only when needed: a view-only user may not have buildings.view / categories.view
    const [assets, buildings, levels, units, categories] = await Promise.all([
        getAssets({ status, warranty }),
        canWrite ? getBuildings() : [],
        canWrite ? getLevels() : [],
        canWrite ? getUnits() : [],
        canWrite && userCan(user, "categories.view") ? getCategories("ASSET") : undefined,
    ]);
    // Without the category permission: the categories already used by assets
    const lists = { buildings, levels, units, categories: categories ?? categoriesFromAssets(assets) };
    const canManageRows = userCan(user, "assets.edit") || userCan(user, "assets.delete");

    return (
        <>
            <PageHeader
                title="Assets"
                description="Equipment to maintain in your buildings — AC, pumps, elevators, generators…"
                actions={
                    <>
                        {/* Categories are managed in Settings → Categories */}
                        <Can permission="categories.view">
                            <Link
                                href="/settings/categories"
                                className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg"
                            >
                                <Tags className="size-4" />
                                Categories
                            </Link>
                        </Can>
                        {/* Hidden without "assets.create" (the API checks it too); Import = Excel wizard */}
                        <Can permission="assets.create">
                            <ImportLink entity="assets" />
                            <AddAssetButton {...lists} defaultOpen={pickFlag(params.new)} />
                        </Can>
                    </>
                }
            />

            <UrlFilterNote labels={labels} clearHref="/assets" />

            <AssetStats assets={assets} />

            <AssetsTable data={assets} editLists={canManageRows ? lists : undefined} />
        </>
    );
}
