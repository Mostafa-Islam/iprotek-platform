/**
 * File: app/(company)/bookings/page.tsx
 * URL: /bookings  (?view=to-approve|today|upcoming|closure|ended · ?facilityId= — the dashboard and the facility rows link
 *      here; filtered by the API in the company time zone, unknown values ignored · ?new=1 = open "Book for a resident")
 * Purpose: Facility bookings for the office (Facility Booking module, facilities.view, Step 37), inside the user's scope:
 *          quick-view tabs with counts, filters, ⋯ approve / reject / cancel / completed / no-show (facilities.approve),
 *          "Book for a resident" (facilities.create).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { CalendarCheck2 } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, userCan } from "@/features/auth/data";
import BookForResidentButton from "@/features/facilities/components/book-for-resident-button";
import BookingViewTabs from "@/features/facilities/components/booking-view-tabs";
import BookingsTable from "@/features/facilities/components/bookings-table";
import { getBookingFormOptions, getBookings } from "@/features/facilities/data";
import { BOOKING_VIEWS } from "@/features/facilities/types";
import { hasModule } from "@/lib/permissions";
import { pickFlag, pickOne } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function BookingsPage({ searchParams }: PageProps<"/bookings">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading bookings…</p>}>
            <BookingsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function BookingsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) {
        return <EmptyState icon={CalendarCheck2} title="Module not enabled" description="Facility booking isn't part of your company's subscription." />;
    }
    if (!userCan(user, "facilities.view")) forbidden();

    // Quick view and facility from the URL (checked; unknown → all)
    const params = await searchParams;
    const view = pickOne(params.view, z.enum(BOOKING_VIEWS));
    const facilityId = pickOne(params.facilityId, z.uuid());
    const canCreate = userCan(user, "facilities.create");
    const [{ bookings, counts, today, truncated }, options] = await Promise.all([getBookings({ view, facilityId }), canCreate ? getBookingFormOptions() : undefined]);
    const facilityName = facilityId ? (bookings[0]?.facilityName ?? options?.facilities.find((f) => f.id === facilityId)?.name ?? "one facility") : null;

    return (
        <>
            <PageHeader
                title="Bookings"
                description={user?.role?.scope === "own" ? "Facility bookings you made" : "Facility bookings of residents — approve, cancel and record the outcome"}
                actions={options && <BookForResidentButton options={options} facilityId={facilityId} today={today} defaultOpen={pickFlag(params.new)} />}
            />
            <UrlFilterNote labels={facilityName ? [facilityName] : []} clearHref={view ? `/bookings?view=${view}` : "/bookings"} />
            <BookingViewTabs active={view} counts={counts} keep={facilityId ? `facilityId=${facilityId}` : undefined} />
            {truncated && <p className="mb-3 text-small text-warning-ink">Showing the first 500 bookings — choose a quick view or filter to narrow the list.</p>}
            <BookingsTable data={bookings} canApprove={userCan(user, "facilities.approve")} />
        </>
    );
}
