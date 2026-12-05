/**
 * File: app/(company)/locations/buildings/page.tsx
 * URL: /locations/buildings
 * Purpose: Buildings list page — page header with actions + buildings table.
 */
import { Suspense } from "react";
import { LayoutGrid, List, MoreVertical } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import AddBuildingButton from "@/features/locations/components/add-building-button";
import BuildingsTable from "@/features/locations/components/buildings-table";
import { getBuildings } from "@/features/locations/data";

export default function BuildingsPage() {
    return (
        <>
            <PageHeader
                title="Buildings"
                description="Manage buildings and their information"
                actions={
                    <>
                        {/* List / grid view toggle (grid view comes later) */}
                        <div className="flex rounded-control border border-border bg-surface p-0.5">
                            <button type="button" aria-label="List view" className="grid size-8 place-items-center rounded-[8px] bg-primary-600 text-white">
                                <List className="size-4" />
                            </button>
                            <button type="button" aria-label="Grid view" className="grid size-8 place-items-center rounded-[8px] text-ink-2 hover:bg-primary-50">
                                <LayoutGrid className="size-4" />
                            </button>
                        </div>

                        {/* Add building — only for roles with buildings.create */}
                        <Suspense fallback={null}>
                            <Can permission="buildings.create">
                                <AddBuildingButton />
                            </Can>
                        </Suspense>

                        {/* More menu: import / export (later) */}
                        <button type="button" aria-label="More" className="grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-primary-50">
                            <MoreVertical className="size-4" />
                        </button>
                    </>
                }
            />

            {/* The header shows at once; the table streams in when the API answers */}
            <Suspense fallback={<p className="text-ink-3">Loading buildings…</p>}>
                <BuildingsList />
            </Suspense>
        </>
    );
}

// Loads buildings from the API (must be inside <Suspense> with Cache Components)
async function BuildingsList() {
    const buildings = await getBuildings();
    return <BuildingsTable data={buildings} />;
}