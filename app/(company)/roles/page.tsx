/**
 * File: app/(company)/roles/page.tsx
 * URL: /roles
 * Purpose: Roles & Permissions page — roles list + "Add Role" (permission matrix).
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import AddRoleButton from "@/features/roles/components/add-role-button";
import RolesTable from "@/features/roles/components/roles-table";
import { getRoles } from "@/features/roles/data";
import { mockSession } from "@/lib/mock-session";

export default function RolesPage() {
    return (
        <>
            <PageHeader
                title="Roles & Permissions"
                description="Configure roles, their data scope and what they can do in each module"
                // Add Role — only for roles with roles.create
                // (modules in the company's plan decide which matrix rows can be selected)
                actions={
                    <Suspense fallback={null}>
                        <Can permission="roles.create">
                            <AddRoleButton enabledModules={mockSession.company.modules} />
                        </Can>
                    </Suspense>
                }
            />

            {/* Table streams in when the API answers */}
            <Suspense fallback={<p className="text-ink-3">Loading roles…</p>}>
                <RolesList />
            </Suspense>
        </>
    );
}

// Roles from the API (each row already has adminCount)
async function RolesList() {
    const roles = await getRoles();
    return <RolesTable data={roles} />;
}