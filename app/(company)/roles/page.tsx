/**
 * File: app/(company)/roles/page.tsx
 * URL: /roles
 * Purpose: Roles & Permissions page — roles list + "Add Role" (permission matrix).
 */
import PageHeader from "@/components/ui/page-header";
import { getAdminCountByRole } from "@/features/admins/data";
import AddRoleButton from "@/features/roles/components/add-role-button";
import RolesTable from "@/features/roles/components/roles-table";
import { getRoles } from "@/features/roles/data";
import { mockSession } from "@/lib/mock-session";

export default async function RolesPage() {
    // Roles + how many admins use each one
    const [roles, counts] = await Promise.all([getRoles(), getAdminCountByRole()]);
    const rows = roles.map((r) => ({ ...r, adminCount: counts[r.id] ?? 0 }));

    return (
        <>
            <PageHeader
                title="Roles & Permissions"
                description="Configure roles, their data scope and what they can do in each module"
                // Modules in the company's plan decide which matrix rows can be selected
                actions={<AddRoleButton enabledModules={mockSession.company.modules} />}
            />

            <RolesTable data={rows} />
        </>
    );
}