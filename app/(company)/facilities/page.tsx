/**
 * File: app/(company)/facilities/page.tsx
 * URL: /facilities  (?tab=closures|blocked&source=ARREARS|MANUAL — the dashboard's "blocked for rent" link)
 * Purpose: Facilities (Facility Booking module, facilities.view, Step 37) — the shared places residents book (gym, pool,
 *          BBQ area, hall…) in the user's buildings: stat cards, tabs Facilities (filters, ⋯ actions) · Closures (all
 *          planned closures and the bookings they still need a decision on) · Blocked units (by hand / rent arrears).
 *          "Add Facility" (facilities.create). Without the module → a short note; without the permission → 403 page.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { CalendarClock, CalendarOff, CheckCircle2, Dumbbell, Hourglass } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddFacilityButton from "@/features/facilities/components/add-facility-button";
import ClosuresPanel from "@/features/facilities/components/closures-panel";
import FacilitiesTable from "@/features/facilities/components/facilities-table";
import UnitBlocksPanel from "@/features/facilities/components/unit-blocks-panel";
import { getBookingFormOptions, getClosures, getFacilities, getFacilityFormOptions, getUnitBlocks } from "@/features/facilities/data";
import { BLOCK_SOURCES } from "@/features/facilities/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function FacilitiesPage({ searchParams }: PageProps<"/facilities">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading facilities…</p>}>
            <FacilitiesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function FacilitiesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "facilities")) {
        return <EmptyState icon={Dumbbell} title="Module not enabled" description="Facility booking isn't part of your company's subscription." />;
    }
    if (!userCan(user, "facilities.view")) forbidden();

    const can = { create: userCan(user, "facilities.create"), edit: userCan(user, "facilities.edit"), delete: userCan(user, "facilities.delete"), approve: userCan(user, "facilities.approve") };
    const params = await searchParams;
    const source = pickOne(params.source, z.enum(BLOCK_SOURCES));
    // Form lists only for users who may add / edit (the unit list of "Block a unit" comes from the booking options)
    const [facilities, options, closures, blocks, bookingOptions] = await Promise.all([
        getFacilities(),
        can.create || can.edit ? getFacilityFormOptions() : undefined,
        getClosures(),
        getUnitBlocks({ source }),
        can.create ? getBookingFormOptions() : undefined,
    ]);

    const toApprove = facilities.reduce((sum, f) => sum + f.toApprove, 0);
    const clashes = closures.reduce((sum, c) => sum + c.flagged, 0);

    return (
        <>
            <PageHeader title="Facilities" description="Shared places residents book — rules, opening hours, closures and approvals" actions={can.create && options && <AddFacilityButton options={options} />} />

            {/* ---------- Stat cards (meaning colours; a good zero is calm) ---------- */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={CheckCircle2} label="Active facilities" value={facilities.filter((f) => f.status === "ACTIVE").length} caption={`${facilities.length} in total`} tone="success" />
                <StatCard icon={Hourglass} label="To approve" value={toApprove} caption={toApprove ? "Bookings waiting for the office" : "Nothing waiting"} tone={toApprove ? "warning" : "primary"} />
                <StatCard icon={CalendarClock} label="Coming up" value={facilities.reduce((sum, f) => sum + f.upcoming, 0)} caption="Open bookings from now on" tone="indigo" />
                <StatCard icon={CalendarOff} label="Closure clashes" value={clashes} caption={clashes ? "Bookings inside a closure — decide" : "None"} tone={clashes ? "danger" : "success"} />
            </div>

            <Tabs
                defaultId={typeof params.tab === "string" ? params.tab : undefined}
                items={[
                    { id: "facilities", label: "Facilities", count: facilities.length, content: <FacilitiesTable data={facilities} options={options} can={can} /> },
                    { id: "closures", label: "Closures", count: closures.length, content: <ClosuresPanel closures={closures} can={can} today="" showFacility /> },
                    {
                        id: "blocked", label: "Blocked units", count: blocks.length, content: (
                            <>
                                {source && (
                                    <p className="mb-3 text-small text-ink-2">
                                        Only {source === "ARREARS" ? "units blocked for rent arrears" : "units blocked by hand"}.{" "}
                                        <Link href="/facilities?tab=blocked" className="font-medium text-primary-600 hover:underline">
                                            Show all
                                        </Link>
                                    </p>
                                )}
                                <UnitBlocksPanel blocks={blocks} options={bookingOptions} can={can} />
                            </>
                        ),
                    },
                ]}
            />
        </>
    );
}
