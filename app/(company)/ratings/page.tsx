/**
 * File: app/(company)/ratings/page.tsx
 * URL: /ratings  (?view=low-open|low · ?staffId= · ?vendorId= — the dashboard, staff and vendor lists link here)
 * Purpose: Ratings of finished jobs (CORE, Step 43, ratings.view) inside the user's scope: the average, the low ones waiting for the
 *          office, and what was done about them (ratings.edit). Work orders and service requests, whatever the company has.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { Star, StarOff, ThumbsDown } from "lucide-react";
import { z } from "zod";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, userCan } from "@/features/auth/data";
import RatingsTable from "@/features/ratings/components/ratings-table";
import { getRatings } from "@/features/ratings/data";
import { RATING_VIEWS } from "@/features/ratings/types";
import { pickOne } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function RatingsPage({ searchParams }: PageProps<"/ratings">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading ratings…</p>}>
            <RatingsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function RatingsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!userCan(user, "ratings.view")) forbidden();
    const params = await searchParams;
    const view = pickOne(params.view, z.enum(RATING_VIEWS));
    const staffId = pickOne(params.staffId, z.uuid());
    const vendorId = pickOne(params.vendorId, z.uuid());
    const { rows, counts, average, canFollowUp, truncated } = await getRatings({ view, staffId, vendorId });

    // Who the list is about, when it was opened from the staff / vendor list
    const who = staffId ? "One technician" : vendorId ? (rows[0]?.vendorName ?? "One vendor") : null;
    const labels = [...(view === "low-open" ? ["Low ratings waiting for the office"] : view === "low" ? ["Low ratings"] : []), ...(who ? [who] : [])];

    return (
        <>
            <PageHeader title="Ratings" description="What residents say about finished work orders and services" />
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard icon={Star} label="Average" value={average === null ? "—" : average.toFixed(1)} caption={`${counts.all} rating(s)`} tone="success" />
                <Link href="/ratings?view=low">
                    <StatCard icon={ThumbsDown} label="Low ratings" value={counts.low} caption="1 or 2 stars" tone="warning" />
                </Link>
                <Link href="/ratings?view=low-open">
                    <StatCard icon={StarOff} label="Waiting for the office" value={counts.lowOpen} caption={counts.lowOpen ? "Call the resident" : "All handled"} tone={counts.lowOpen ? "danger" : "success"} />
                </Link>
            </div>
            <UrlFilterNote labels={labels} clearHref="/ratings" />
            {truncated && <p className="mb-3 text-small text-warning-ink">Showing the latest 500 ratings — the Ratings report covers any period.</p>}
            <RatingsTable data={rows} canEdit={userCan(user, "ratings.edit")} canFollowUp={canFollowUp} />
        </>
    );
}
