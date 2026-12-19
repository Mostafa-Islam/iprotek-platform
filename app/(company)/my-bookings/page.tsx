/**
 * File: app/(company)/my-bookings/page.tsx
 * URL: /my-bookings
 * Purpose: "My Bookings" for residents (bookings.view, Step 37): their unit's facility bookings — cancel before the cut-off,
 *          see the office's decision. "Book a facility" (bookings.create). A blocked unit sees the reason. Logins that
 *          aren't a current resident get a short note (the API answers an empty list for them, never an error).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { CalendarCheck2, CalendarPlus } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MyBookingsList from "@/features/facilities/components/my-bookings-list";
import { getMyBookings } from "@/features/facilities/data";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MyBookingsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading your bookings…</Tx></p>}>
            <MyBookingsContent />
        </Suspense>
    );
}

async function MyBookingsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) return <EmptyState icon={CalendarCheck2} title="Not available" description="Facility booking isn't part of your building's services yet." />;
    if (!userCan(user, "bookings.view")) forbidden();
    const mine = await getMyBookings();
    const canBook = userCan(user, "bookings.create") && !mine.blockedReason;

    return (
        <>
            <PageHeader
                title="My Bookings"
                description={mine.unitNumber ? `Facility bookings of ${mine.unitNumber}, ${mine.buildingName}` : "Facility bookings of your unit"}
                actions={
                    mine.resident && canBook ? (
                        <Link href="/book" className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                            <CalendarPlus className="size-4" /> <Tx>Book a facility</Tx>
                        </Link>
                    ) : undefined
                }
            />
            {mine.blockedReason && (
                <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">
                    <Tx>New bookings are blocked for your unit: {mine.blockedReason}</Tx>
                </p>
            )}
            {mine.resident ? (
                <MyBookingsList bookings={mine.bookings} canBook={canBook} />
            ) : (
                <EmptyState icon={CalendarCheck2} title="For residents" description="This page lists a resident's own bookings. Office staff manage bookings on the Bookings page." />
            )}
        </>
    );
}
