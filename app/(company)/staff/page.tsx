/**
 * File: app/(company)/staff/page.tsx
 * URL: /staff
 * Purpose: Staff page (core, People) — header with "Add Staff" + staff table
 *          (filters: building, skill, status).
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import Can from "@/features/auth/components/can";
import { getBuildings } from "@/features/locations/data";
import AddStaffButton from "@/features/staff/components/add-staff-button";
import StaffTable from "@/features/staff/components/staff-table";
import { getStaff } from "@/features/staff/data";

// Page shell: data is loaded inside <Suspense> (required by Next.js Cache Components)
export default function StaffPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading staff…</p>}>
            <StaffContent />
        </Suspense>
    );
}

// Loads staff + buildings (filter and form), then renders header + table
async function StaffContent() {
    const [staff, buildings] = await Promise.all([getStaff(), getBuildings()]);

    return (
        <>
            <PageHeader
                title="Staff"
                description="Technicians, security, cleaners and other employees who do the work"
                actions={
                    // Hidden without "staff.create" (the API checks it too)
                    <Can permission="staff.create">
                        <AddStaffButton buildings={buildings} />
                    </Can>
                }
            />

            <StaffTable data={staff} buildings={buildings} />
        </>
    );
}
