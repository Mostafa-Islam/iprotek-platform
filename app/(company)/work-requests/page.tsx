/**
 * File: app/(company)/work-requests/page.tsx
 * URL: /work-requests  (?status=SUBMITTED,APPROVED from the dashboard — filtered by the API, unknown values ignored)
 * Purpose: Work Requests (Maintenance module). Reviewers: all requests in their scope, with stat cards,
 *          status chips, filters and search. Requesters (residents, staff): "My Requests" — only their own
 *          (the API's data scope) — and "New Request".
 *          "?new=1" (dashboard quick action) opens the Add form at once (only when the user may add).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { WR_STATUS_LABEL } from "@/features/maintenance/work-requests/tones";
import { WR_STATUSES } from "@/features/maintenance/work-requests/types";
import { pickFlag, pickList } from "@/lib/url-filters";
import PageHeader from "@/components/ui/page-header";
import JobsToRate from "@/features/ratings/components/jobs-to-rate";
import { getMyRatings } from "@/features/ratings/data";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import AddWorkRequestButton from "@/features/maintenance/work-requests/components/add-work-request-button";
import MyRequestsCards from "@/features/maintenance/work-requests/components/my-requests-cards";
import WorkRequestStats from "@/features/maintenance/work-requests/components/work-request-stats";
import WorkRequestsTable from "@/features/maintenance/work-requests/components/work-requests-table";
import { getWorkRequestFormOptions, getWorkRequests } from "@/features/maintenance/work-requests/data";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function WorkRequestsPage({ searchParams }: PageProps<"/work-requests">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading requests…</Tx></p>}>
            <WorkRequestsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function WorkRequestsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Dashboard links: statuses the API filters (unknown ones ignored)
    const params = await searchParams;
    const status = pickList(params.status, z.enum(WR_STATUSES));
    const user = await getCurrentUser();
    const canCreate = userCan(user, "work-requests.create");
    // "own" scope = a requester: only their own requests, no requester column
    const requesterView = user?.role?.scope === "own";

    const [requests, options, tz, ratings] = await Promise.all([getWorkRequests({ status }), canCreate ? getWorkRequestFormOptions() : undefined, getTimeZone(), requesterView && userCan(user, "ratings.create") ? getMyRatings() : undefined]);

    return (
        <>
            <PageHeader
                title={requesterView ? "My Requests" : "Work Requests"}
                description={requesterView ? "Report a problem and follow what happens to it" : "Problems reported by residents and staff — review, approve, reject or convert them"}
                actions={options && <AddWorkRequestButton options={options} defaultOpen={pickFlag(params.new)} />}
            />

            <UrlFilterNote labels={status ? [status.map((s) => WR_STATUS_LABEL[s]).join(", ")] : []} clearHref="/work-requests" />

            {/* A resident's finished jobs still to rate (core, Step 43) */}
            {ratings && <JobsToRate jobs={ratings.waiting} />}

            {/* Residents: cards for the phone; everybody else: numbers and the table */}
            {user?.residentId && requesterView ? (
                <MyRequestsCards requests={requests} />
            ) : (
                <>
                    <WorkRequestStats data={requests} tz={tz} />
                    <WorkRequestsTable data={requests} showRequester={!requesterView} />
                </>
            )}
        </>
    );
}
