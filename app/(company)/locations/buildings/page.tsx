/**
 * File: app/(company)/locations/buildings/page.tsx
 * URL: /locations/buildings
 * Purpose: Buildings list page — page header with actions + buildings table.
 */
import { LayoutGrid, List, MoreVertical } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import BuildingsTable from "@/features/locations/components/buildings-table";
import { getBuildings } from "@/features/locations/data";
import AddBuildingButton from "@/features/locations/components/add-building-button";
export default async function BuildingsPage() {
    // Load data on the server (mock now, API later)
    const buildings = await getBuildings();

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

                        {/* Add building — opens the 4-step Add Building modal */}
                        <AddBuildingButton />

                        {/* More menu: import / export (later) */}
                        <button type="button" aria-label="More" className="grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-primary-50">
                            <MoreVertical className="size-4" />
                        </button>
                    </>
                }
            />

            <BuildingsTable data={buildings} />
        </>
    );
}