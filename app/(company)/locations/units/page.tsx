/**
 * File: app/(company)/locations/units/page.tsx
 * URL: /locations/units
 * Purpose: Units list page — header with actions + units table (Units / Other Areas tabs).
 */
import { LayoutGrid } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import AddUnitButton from "@/features/locations/components/add-unit-button";
import UnitsTable from "@/features/locations/components/units-table";
import { getBuildingOptions, getBuildings, getLevels, getUnits } from "@/features/locations/data";

export default async function UnitsPage() {
    // Load everything the page needs at the same time
    const [units, buildingOptions, buildings, levels] = await Promise.all([
        getUnits(),
        getBuildingOptions(),
        getBuildings(), // for the Add Unit form
        getLevels(),    // for the Add Unit form
    ]);

    return (
        <>
            <PageHeader
                title="Units"
                description="Manage individual units, common areas and their configuration"
                actions={
                    <>
                        {/* Unit layout view (later) */}
                        <button type="button" className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-primary-50">
                            <LayoutGrid className="size-4" />
                            Unit Layout
                        </button>

                        {/* Add unit — opens the bulk Add Unit modal */}
                        <AddUnitButton buildings={buildings} levels={levels} />
                    </>
                }
            />

            <UnitsTable data={units} buildingOptions={buildingOptions} />
        </>
    );
}