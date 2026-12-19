/**
 * File: app/(company)/my-appointments/page.tsx
 * URL: /my-appointments
 * Purpose: "My Appointments" for residents with a portal login (appointments.view, Step 35): maintenance visits to their
 *          CURRENT unit — confirm a proposed time or ask for another one. Logins that aren't a resident (e.g. an admin
 *          with "*") get a short note instead (the API answers an empty list for them, never an error).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { CalendarCheck } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MyAppointmentsList from "@/features/maintenance/appointments/components/my-appointments-list";
import { getMyAppointments } from "@/features/maintenance/appointments/data";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MyAppointmentsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading your visits…</Tx></p>}>
            <MyAppointmentsContent />
        </Suspense>
    );
}

async function MyAppointmentsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={CalendarCheck} title="Not available" description="Maintenance visits aren't part of your building's services yet." />;
    }
    if (!userCan(user, "appointments.view")) forbidden();
    const mine = await getMyAppointments();

    return (
        <>
            <PageHeader title="My Appointments" description={mine.unitNumber ? `Maintenance visits to ${mine.unitNumber}` : "Maintenance visits to your unit"} />
            {mine.resident ? (
                <MyAppointmentsList appointments={mine.appointments} />
            ) : (
                <EmptyState icon={CalendarCheck} title="For residents" description="This page lists visits to a resident's own unit. Office staff manage visits on the Appointments page." />
            )}
        </>
    );
}
