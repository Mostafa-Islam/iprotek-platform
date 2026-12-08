/**
 * File: app/(company)/assets/page.tsx
 * URL: /assets
 * Purpose: Asset Register (Maintenance module) — header with "Categories", "Import" (Excel wizard) + "Add Asset",
 *          4 stat cards, and the assets table (filters: building, category, status, criticality).
 */
import { Suspense } from "react";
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
export default function AssetsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading assets…</p>}>
            <AssetsContent />
        </Suspense>
    );
}

// Loads the assets (+ the form lists only for users who can add / edit), then renders the page
async function AssetsContent() {
    const user = await getCurrentUser();
    const canWrite = userCan(user, "assets.create") || userCan(user, "assets.edit");

    // Form lists only when needed: a view-only user may not have buildings.view / categories.view
    const [assets, buildings, levels, units, categories] = await Promise.all([
        getAssets(),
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
                            <AddAssetButton {...lists} />
                        </Can>
                    </>
                }
            />

            <AssetStats assets={assets} />

            <AssetsTable data={assets} editLists={canManageRows ? lists : undefined} />
        </>
    );
}
