/**
 * File: app/(company)/locations/levels/page.tsx
 * URL: /locations/levels
 * Purpose: Levels list page — page header with the Add Level button + levels table.
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import AddLevelButton from "@/features/locations/components/add-level-button";
import LevelsTable from "@/features/locations/components/levels-table";
import { getBuildingOptions, getBuildings, getLevels, getUnits } from "@/features/locations/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function LevelsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading levels…</p>}>
            <LevelsContent />
        </Suspense>
    );
}

// Loads data from the API, then renders the header + table
async function LevelsContent() {
    // Load everything the page and the Add Level form need, at the same time
    const [levels, buildingOptions, buildings, units] = await Promise.all([
        getLevels(),
        getBuildingOptions(),
        getBuildings(), // Add Level: building list
        getUnits(),     // Add Level: to copy a level's layout
    ]);

    return (
        <>
            <PageHeader
                title="Levels"
                description="Manage building levels, floors and areas within each building"
                actions={
                    // Hidden without "levels.create" (the API checks it too)
                    <Can permission="levels.create">
                        <AddLevelButton buildings={buildings} levels={levels} units={units} />
                    </Can>
                }
            />

            <LevelsTable data={levels} buildingOptions={buildingOptions} />
        </>
    );
}