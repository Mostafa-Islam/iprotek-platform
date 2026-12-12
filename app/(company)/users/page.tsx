/**
 * File: app/(company)/users/page.tsx
 * URL: /users  (?status=ACTIVE, ?documents=expiring|expired from the dashboard — filtered by the API, unknown values
 *      ignored; documents only with resident-documents.view, otherwise ignored too)
 * Purpose: Users (residents) page — header with "Import" (Excel wizard) and "Add User" + residents table
 *          (Members / Non-members tabs, building → level → unit filters).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { pickOne } from "@/lib/url-filters";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getRoles } from "@/features/roles/data";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import AddResidentButton from "@/features/users/components/add-resident-button";
import ResidentsTable from "@/features/users/components/residents-table";
import { getResidents } from "@/features/users/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function UsersPage({ searchParams }: PageProps<"/users">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading users…</p>}>
            <UsersContent searchParams={searchParams} />
        </Suspense>
    );
}

// Loads residents + the location lists (unit picker and filters) + roles (portal access), then renders header + table
async function UsersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Dashboard links: ?status=ACTIVE, ?documents=expiring|expired (API filters; documents only when the user may see them)
    const params = await searchParams;
    const status = pickOne(params.status, z.enum(["ACTIVE", "INACTIVE"]));
    const user = await getCurrentUser();
    const documents = userCan(user, "resident-documents.view") ? pickOne(params.documents, z.enum(["expiring", "expired"])) : undefined;
    const canGrant = userCan(user, "admins.create") && userCan(user, "roles.view");
    const [residents, buildings, levels, units, roles] = await Promise.all([
        getResidents({ status, documents }),
        getBuildings(),
        getLevels(),
        getUnits(),
        canGrant ? getRoles() : undefined,
    ]);
    // Only enabled roles can be given to a login
    const roleOptions = roles?.filter((r) => r.enabled).map((r) => ({ id: r.id, name: r.name }));

    return (
        <>
            <PageHeader
                title="Users"
                description="Owners, tenants and members living in your units"
                actions={
                    // Hidden without "residents.create" (the API checks it too); Import = Excel wizard
                    <Can permission="residents.create">
                        <ImportLink entity="residents" />
                        <AddResidentButton buildings={buildings} levels={levels} units={units} />
                    </Can>
                }
            />

            <UrlFilterNote
                labels={[
                    ...(status ? [status === "ACTIVE" ? "Active" : "Inactive"] : []),
                    ...(documents ? [documents === "expired" ? "Expired documents" : "Documents expiring in 30 days"] : []),
                ]}
                clearHref="/users"
            />

            <ResidentsTable data={residents} buildings={buildings} levels={levels} units={units} roles={roleOptions} />
        </>
    );
}
