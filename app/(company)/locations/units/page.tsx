/**
 * File: app/(company)/locations/units/page.tsx
 * URL: /locations/units
 * Purpose: Units list page — header with actions (Import → Excel wizard, Add Unit) + units table (Units / Other Areas tabs).
 */
import { Suspense } from "react";
import { LayoutGrid } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import Can from "@/features/auth/components/can";
import AddUnitButton from "@/features/locations/components/add-unit-button";
import UnitsTable from "@/features/locations/components/units-table";
import { getBuildingOptions, getBuildings, getLevels, getUnits } from "@/features/locations/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function UnitsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading units…</p>}>
            <UnitsContent />
        </Suspense>
    );
}

// Loads data from the API, then renders the header + table
async function UnitsContent() {
    // Load everything the page needs at the same time
    const [units, buildingOptions, buildings, levels] = await Promise.all([
        getUnits(),           // table + Add Unit (next free numbers)
        getBuildingOptions(),
        getBuildings(),       // for the Add Unit form
        getLevels(),          // for the Add Unit form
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

                        {/* Add unit — opens the bulk Add Unit modal; Import = Excel (hidden without "units.create") */}
                        <Can permission="units.create">
                            <ImportLink entity="units" />
                            <AddUnitButton buildings={buildings} levels={levels} units={units} />
                        </Can>
                    </>
                }
            />

            <UnitsTable data={units} buildingOptions={buildingOptions} />
        </>
    );
}
