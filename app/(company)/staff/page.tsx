/**
 * File: app/(company)/staff/page.tsx
 * URL: /staff  (?status=ACTIVE from the dashboard — filtered by the API, unknown values ignored)
 * Purpose: Staff page (core, People) — header with "Import" (Excel wizard) and "Add Staff" + staff table
 *          (filters: building, skill, status). Portal access items need "admins.create";
 *          the "Work orders" link needs the Maintenance module + "work-orders.view".
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { pickOne } from "@/lib/url-filters";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getBuildings } from "@/features/locations/data";
import AddStaffButton from "@/features/staff/components/add-staff-button";
import StaffTable from "@/features/staff/components/staff-table";
import { getAverages } from "@/features/ratings/data";
import { getStaff } from "@/features/staff/data";
import { getRoles } from "@/features/roles/data";
import { hasModule } from "@/lib/permissions";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function StaffPage({ searchParams }: PageProps<"/staff">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading staff…</p>}>
            <StaffContent searchParams={searchParams} />
        </Suspense>
    );
}

// Loads staff + buildings (filter and form) + roles (portal access), then renders header + table
async function StaffContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Dashboard link: ?status=ACTIVE (API filter)
    const status = pickOne((await searchParams).status, z.enum(["ACTIVE", "INACTIVE"]));
    const user = await getCurrentUser();
    const canGrant = userCan(user, "admins.create") && userCan(user, "roles.view");
    const [staff, buildings, roles, ratings] = await Promise.all([getStaff({ status }), getBuildings(), canGrant ? getRoles() : undefined, userCan(user, "ratings.view") ? getAverages("staff") : undefined]);
    // Only enabled roles can be given to a login
    const roleOptions = roles?.filter((r) => r.enabled).map((r) => ({ id: r.id, name: r.name }));
    const showWorkOrders = hasModule(user, "maintenance") && userCan(user, "work-orders.view");

    return (
        <>
            <PageHeader
                title="Staff"
                description="Technicians, security, cleaners and other employees who do the work"
                actions={
                    // Hidden without "staff.create" (the API checks it too); Import = Excel wizard
                    <Can permission="staff.create">
                        <ImportLink entity="staff" />
                        <AddStaffButton buildings={buildings} />
                    </Can>
                }
            />

            <UrlFilterNote labels={status ? [status === "ACTIVE" ? "Active" : "Inactive"] : []} clearHref="/staff" />

            <StaffTable data={staff} buildings={buildings} roles={roleOptions} showWorkOrders={showWorkOrders} ratings={ratings} />
        </>
    );
}
