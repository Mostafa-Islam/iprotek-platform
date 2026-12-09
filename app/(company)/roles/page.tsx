/**
 * File: app/(company)/roles/page.tsx
 * URL: /roles
 * Purpose: Roles & Permissions page — roles list + "Add Role" (permission matrix).
 *          The company's modules (subscriptions, /auth/me) decide which matrix rows can be selected; permissions
 *          of modules outside the plan are kept on save (greyed out).
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import AddRoleButton from "@/features/roles/components/add-role-button";
import RolesTable from "@/features/roles/components/roles-table";
import { getRoles } from "@/features/roles/data";
import { getCurrentUser } from "@/features/auth/data";
import type { ModuleKey } from "@/config/modules";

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
                            <AddRole />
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

// Modules in the company's plan (core + active sellable modules)
async function companyModules(): Promise<ModuleKey[]> {
    return (await getCurrentUser())?.company?.modules ?? [];
}

// "Add Role" with the company's modules
async function AddRole() {
    return <AddRoleButton enabledModules={await companyModules()} />;
}

// Roles from the API (each row already has adminCount)
async function RolesList() {
    const [roles, modules] = await Promise.all([getRoles(), companyModules()]);
    return <RolesTable data={roles} enabledModules={modules} />;
}