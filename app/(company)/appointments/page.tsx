/**
 * File: app/(company)/appointments/page.tsx
 * URL: /appointments  (?view=to-book | today | week | no-access — the dashboard's "Visits to book" / "Today's visits"
 *      link here; filtered by the API in the company time zone, unknown values ignored)
 * Purpose: Appointments (Maintenance module, work-orders.view, Step 35) — tenant visits to occupied units inside the
 *          user's work-order scope (a technician sees the visits of their own work orders): quick-view tabs with counts,
 *          filters (search, building, technician) and the office actions in the ⋯ menu (work-orders.edit). New visits
 *          are booked from the work order's page ("Tenant visit" card) or made by PPM plans that need one.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { z } from "zod";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AppointmentViewTabs from "@/features/maintenance/appointments/components/appointment-view-tabs";
import AppointmentsTable from "@/features/maintenance/appointments/components/appointments-table";
import { getAppointments } from "@/features/maintenance/appointments/data";
import { APPOINTMENT_VIEWS } from "@/features/maintenance/appointments/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function AppointmentsPage({ searchParams }: PageProps<"/appointments">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading visits…</p>}>
            <AppointmentsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function AppointmentsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={CalendarDays} title="Module not enabled" description="Tenant appointments come with the Asset & Maintenance module." />;
    }
    if (!userCan(user, "work-orders.view")) forbidden();

    // Quick view from the URL (checked; unknown → all)
    const params = await searchParams;
    const view = pickOne(params.view, z.enum(APPOINTMENT_VIEWS));
    const { appointments, counts, truncated } = await getAppointments({ view });

    return (
        <>
            <PageHeader
                title="Appointments"
                description={user?.role?.scope === "own" ? "Visits to residents' units on your work orders" : "Visits to occupied units, agreed with the residents"}
            />
            <AppointmentViewTabs active={view} counts={counts} />
            {truncated && <p className="mb-3 text-small text-warning-ink">Showing the first 500 visits — choose a quick view or filter to narrow the list.</p>}
            <AppointmentsTable data={appointments} canEdit={userCan(user, "work-orders.edit")} />
        </>
    );
}
