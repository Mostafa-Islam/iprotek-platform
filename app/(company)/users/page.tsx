/**
 * File: app/(company)/users/page.tsx
 * URL: /users
 * Purpose: Users (residents) page — header with "Add User" + residents table
 *          (Members / Non-members tabs, building → level → unit filters).
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import AddResidentButton from "@/features/users/components/add-resident-button";
import ResidentsTable from "@/features/users/components/residents-table";
import { getResidents } from "@/features/users/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function UsersPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading users…</p>}>
            <UsersContent />
        </Suspense>
    );
}

// Loads residents + the location lists (unit picker and filters), then renders header + table
async function UsersContent() {
    const [residents, buildings, levels, units] = await Promise.all([getResidents(), getBuildings(), getLevels(), getUnits()]);

    return (
        <>
            <PageHeader
                title="Users"
                description="Owners, tenants and members living in your units"
                actions={
                    // Hidden without "residents.create" (the API checks it too)
                    <Can permission="residents.create">
                        <AddResidentButton buildings={buildings} levels={levels} units={units} />
                    </Can>
                }
            />

            <ResidentsTable data={residents} buildings={buildings} levels={levels} units={units} />
        </>
    );
}
