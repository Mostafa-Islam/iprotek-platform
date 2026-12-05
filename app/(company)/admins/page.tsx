/**
 * File: app/(company)/admins/page.tsx
 * URL: /admins
 * Purpose: Admin Management page — admins list + "Add Admin" / "Bulk Import" actions.
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import AddAdminButton from "@/features/admins/components/add-admin-button";
import AdminsTable from "@/features/admins/components/admins-table";
import { getAdmins } from "@/features/admins/data";
import { getBuildings } from "@/features/locations/data";
import { getRoles } from "@/features/roles/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function AdminsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading admins…</p>}>
            <AdminsContent />
        </Suspense>
    );
}

async function AdminsContent() {
    const [admins, roles, buildings] = await Promise.all([getAdmins(), getRoles(), getBuildings()]);

    // Join: add the role name/scope and building names to every admin (the table only shows text)
    const rows = admins.map((a) => {
        const role = roles.find((r) => r.id === a.roleId);
        return {
            ...a,
            roleName: role?.name ?? "—",
            roleScope: role?.scope ?? "assigned",
            buildingNames: a.buildingIds.map((id) => buildings.find((b) => b.id === id)?.name ?? id),
        };
    });

    // Role filter options use the role NAME (that's what the column shows)
    const roleOptions = roles.map((r) => ({ label: r.name, value: r.name }));

    return (
        <>
            <PageHeader
                title="Admin Management"
                description="Manage admin staff and team members across your buildings"
                // Add Admin — only for roles with admins.create (already inside Suspense)
                actions={
                    <Can permission="admins.create">
                        <AddAdminButton roles={roles} buildings={buildings} />
                    </Can>
                }
            />

            <AdminsTable data={rows} roleOptions={roleOptions} roles={roles} buildings={buildings} />
        </>
    );
}